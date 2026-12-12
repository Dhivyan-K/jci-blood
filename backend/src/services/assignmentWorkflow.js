import mongoose from 'mongoose';
import Assignment from '../models/Assignment.js';
import BloodRequest from '../models/BloodRequest.js';
import Donor from '../models/Donor.js';
import { redCellCompatibility } from './bloodCompatibility.js';
import { notifyUsers, writeAudit } from './notifications.js';

const activeRequests = ['Searching Donors', 'Donors Assigned', 'Coordination'];
const activeAssignments = [
  'Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed',
  'Proposed', 'Alternative Accepted', 'Donation Pending',
];

export class AssignmentWorkflowError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.name = 'AssignmentWorkflowError';
    this.status = status;
  }
}

export async function assignDonorsToRequest({ requestId, donorIds, admin }) {
  if (!mongoose.isValidObjectId(requestId)) throw new AssignmentWorkflowError('Invalid request ID', 400);
  if (!Array.isArray(donorIds) || donorIds.length < 1 || donorIds.length > 20
    || donorIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new AssignmentWorkflowError('Select between 1 and 20 valid donor profiles', 400);
  }
  if (new Set(donorIds.map(String)).size !== donorIds.length) {
    throw new AssignmentWorkflowError('Duplicate donors were selected', 400);
  }

  const session = await mongoose.startSession();
  let createdAssignments = [];
  try {
    await session.withTransaction(async () => {
      const request = await BloodRequest.findById(requestId).session(session);
      if (!request) throw new AssignmentWorkflowError('Blood request not found', 404);
      if (request.isArchived || !activeRequests.includes(request.status)) {
        throw new AssignmentWorkflowError('Approve the active request before assigning donors');
      }

      const donors = await Donor.find({ _id: { $in: donorIds } })
        .populate('user', 'accountStatus')
        .session(session)
        .lean();
      if (donors.length !== donorIds.length) {
        throw new AssignmentWorkflowError('One or more donor profiles were not found', 404);
      }
      const unsuitable = donors.filter((donor) => donor.profileStatus === 'Inactive'
        || donor.availabilityStatus !== 'Available'
        || donor.user?.accountStatus !== 'active'
        || donor.healthEligibilityDeclaration !== true
        || redCellCompatibility(donor.bloodGroup, request.bloodGroup) !== 'Compatible');
      if (unsuitable.length) {
        throw new AssignmentWorkflowError('One or more selected donors no longer meet initial eligibility and red-cell compatibility screening');
      }

      const lockResult = await Donor.updateMany(
        { _id: { $in: donorIds } },
        { $inc: { assignmentRevision: 1 } },
        { session },
      );
      if (lockResult.matchedCount !== donorIds.length) {
        throw new AssignmentWorkflowError('One or more donor profiles changed; refresh donor matching');
      }

      const [existing, conflicting] = await Promise.all([
        Assignment.find({ bloodRequest: request._id, donor: { $in: donorIds } }).select('_id').session(session).lean(),
        Assignment.find({ donor: { $in: donorIds }, status: { $in: activeAssignments } }).select('donor').session(session).lean(),
      ]);
      if (existing.length) throw new AssignmentWorkflowError('A selected donor has already been assigned to this request');
      if (conflicting.length) throw new AssignmentWorkflowError('A selected donor has another active assignment; refresh donor matching');

      createdAssignments = await Assignment.insertMany(donors.map((donor) => ({
        bloodRequest: request._id,
        donor: donor._id,
        requester: request.requester,
        assignmentDate: new Date(),
        status: 'Awaiting Response',
      })), { session, ordered: true });

      request.status = 'Donors Assigned';
      await request.save({ session });

      for (const assignment of createdAssignments) {
        const donor = donors.find((item) => item._id.equals(assignment.donor));
        await notifyUsers([donor.user._id], {
          title: 'Blood request assignment',
          message: `You have been invited to respond to request ${request.requestCode || request._id}.`,
          category: 'Assignments',
          request: request._id,
          donor: donor._id,
          assignment: assignment._id,
          dedupeKey: `assignment:${assignment._id}:assigned:donor`,
        }, { session });
      }
      await notifyUsers([request.requester], {
        title: 'Donors assigned to your request',
        message: 'Donors have been assigned to your blood request. Open your request to view the assigned donor details.',
        category: 'Assignments',
        request: request._id,
        assignment: createdAssignments[0]._id,
        dedupeKey: `request:${request._id}:assigned:${createdAssignments[0]._id}`,
      }, { session });
      await writeAudit(
        admin,
        'request.donors_assigned',
        'Request',
        request._id,
        { donorIds: donors.map((donor) => donor._id), assignmentIds: createdAssignments.map((item) => item._id) },
        { session },
      );
    });
    return createdAssignments;
  } finally {
    await session.endSession();
  }
}
