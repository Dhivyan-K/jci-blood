import express from 'express';
import mongoose from 'mongoose';
import { protect, requireAdmin } from '../middleware/auth.js';
import Assignment from '../models/Assignment.js';
import BloodRequest from '../models/BloodRequest.js';
import Donor from '../models/Donor.js';
import Donation from '../models/Donation.js';
import DonationCorrection from '../models/DonationCorrection.js';
import { notifyAdmins, notifyUsers, writeAudit } from '../services/notifications.js';
import { assignDonorsToRequest, AssignmentWorkflowError } from '../services/assignmentWorkflow.js';

const router = express.Router();
router.use(protect);
const terminalRequests = ['Rejected', 'Cancelled', 'Completed', 'Unfulfilled'];
const donorAccepted = ['Accepted', 'Alternative Accepted'];

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { bloodRequestId, donorId } = req.body || {};
    if (!mongoose.isValidObjectId(bloodRequestId) || !mongoose.isValidObjectId(donorId)) {
      return res.status(400).json({ message: 'Valid request and donor IDs are required' });
    }
    const assignments = await assignDonorsToRequest({
      requestId: bloodRequestId,
      donorIds: [donorId],
      admin: req.user,
    });
    return res.status(201).json({ data: assignments[0] });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'This donor already has an assignment for the request' });
    if (error instanceof AssignmentWorkflowError) return res.status(error.status).json({ message: error.message });
    if (/Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || '')) {
      return res.status(503).json({ message: 'Donor assignment requires MongoDB transactions. Configure the database as a replica set before assigning donors.' });
    }
    return next(error);
  }
});

router.get('/mine', async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ requester: req.user._id }).populate('bloodRequest').populate('donor').sort({ assignmentDate: -1 }).lean();
    return res.json({ data: assignments });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/donor-response', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid assignment ID' });
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: 'Donor profile not found' });
    const assignment = await Assignment.findOne({ _id: req.params.id, donor: donor._id });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!['Awaiting Response', 'Assigned'].includes(assignment.status)) return res.status(409).json({ message: 'This assignment is no longer awaiting a response' });
    const request = await BloodRequest.findById(assignment.bloodRequest);
    if (!request || terminalRequests.includes(request.status)) return res.status(409).json({ message: 'The blood request is no longer active' });

    const { response, proposedArrivalDateTime } = req.body || {};
    if (!['accept', 'decline', 'propose'].includes(response)) return res.status(400).json({ message: 'Response must be accept, decline or propose' });
    if (response === 'propose') {
      const proposed = new Date(proposedArrivalDateTime);
      if (!proposedArrivalDateTime || Number.isNaN(proposed.getTime()) || proposed <= new Date()) return res.status(400).json({ message: 'A future alternative date and time is required' });
      assignment.status = 'Alternative Proposed';
      assignment.proposedArrivalDateTime = proposed;
    } else {
      assignment.status = response === 'accept' ? 'Accepted' : 'Declined';
    }
    await assignment.save();
    if (response !== 'decline' && request.status === 'Donors Assigned') {
      request.status = 'Coordination';
      await request.save();
    } else if (response === 'decline' && request.status === 'Donors Assigned') {
      const activeCount = await Assignment.countDocuments({
        bloodRequest: request._id,
        status: { $in: ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'] },
      });
      if (activeCount === 0) {
        request.status = 'Searching Donors';
        await request.save();
      }
    }
    const label = response === 'accept' ? 'accepted' : response === 'decline' ? 'declined' : 'proposed an alternative time for';
    await Promise.all([
      notifyAdmins({ title: `Donor ${response === 'propose' ? 'proposed another time' : response === 'accept' ? 'accepted an assignment' : 'declined an assignment'}`, message: `${donor.fullName} ${label} ${request.requestCode}.`, category: 'Assignments', request: request._id, donor: donor._id, assignment: assignment._id }),
      notifyUsers([assignment.requester], { title: `Donor ${response === 'propose' ? 'proposed another time' : response === 'accept' ? 'accepted your request' : 'declined the request'}`, message: `${donor.fullName} ${label} your blood request.`, category: 'Assignments', request: request._id, donor: donor._id, assignment: assignment._id }),
      writeAudit(req.user, `assignment.donor_${response}`, 'Assignment', assignment._id, response === 'propose' ? { proposedArrivalDateTime: assignment.proposedArrivalDateTime } : {}),
    ]);
    return res.json({ data: assignment });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/requester-response', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid assignment ID' });
    const assignment = await Assignment.findOne({ _id: req.params.id, requester: req.user._id });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (assignment.status !== 'Alternative Proposed') return res.status(409).json({ message: 'There is no alternative time awaiting a decision' });
    const { response } = req.body || {};
    if (!['accept_alternative', 'decline_alternative'].includes(response)) return res.status(400).json({ message: 'Response must accept_alternative or decline_alternative' });
    assignment.status = response === 'accept_alternative' ? 'Alternative Accepted' : 'Alternative Declined';
    assignment.requesterAcceptedAlternative = response === 'accept_alternative';
    if (response === 'accept_alternative') assignment.agreedArrivalDateTime = assignment.proposedArrivalDateTime;
    await assignment.save();
    const request = await BloodRequest.findById(assignment.bloodRequest);
    if (response === 'accept_alternative' && request?.status === 'Donors Assigned') {
      request.status = 'Coordination';
      await request.save();
    }
    const donor = await Donor.findById(assignment.donor).select('user fullName');
    await Promise.all([
      notifyUsers([donor?.user], { title: `Requester ${response === 'accept_alternative' ? 'accepted' : 'declined'} your proposed time`, message: `${assignment.requester.toString()} responded to your alternative time.`, category: 'Assignments', request: assignment.bloodRequest, donor: assignment.donor, assignment: assignment._id }),
      notifyAdmins({ title: `Alternative time ${response === 'accept_alternative' ? 'accepted' : 'declined'}`, message: `The requester responded to ${donor?.fullName || 'a donor'}'s proposal.`, category: 'Assignments', request: assignment.bloodRequest, donor: assignment.donor, assignment: assignment._id }),
      writeAudit(req.user, `assignment.requester_${response}`, 'Assignment', assignment._id),
    ]);
    return res.json({ data: assignment });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/report-no-show', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid assignment ID' });
    const reason = String(req.body?.reason || '').trim();
    const assignment = await Assignment.findOne({ _id: req.params.id, requester: req.user._id });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!donorAccepted.includes(assignment.status)) return res.status(409).json({ message: 'Only an accepted donor assignment can be reported as a no-show' });
    if (!reason || reason.length > 1000) return res.status(400).json({ message: 'A no-show report explanation is required' });
    assignment.status = 'Not Donated';
    assignment.donationStatus = 'Not Donated';
    assignment.noShowReportedAt = new Date();
    assignment.noShowReport = reason;
    await assignment.save();
    const request = await BloodRequest.findById(assignment.bloodRequest);
    const donor = await Donor.findById(assignment.donor).select('user fullName');
    await Promise.all([
      notifyAdmins({ title: 'Donor no-show reported', message: `${donor?.fullName || 'A donor'} · ${request?.requestCode}: ${reason}`, category: 'Assignments', request: request?._id, donor: assignment.donor, assignment: assignment._id }),
      notifyUsers([req.user._id], { title: 'No-show report received', message: `Your report for ${request?.requestCode} has been sent to Admin. The request remains active.`, category: 'Assignments', request: request?._id, donor: assignment.donor, assignment: assignment._id }),
      writeAudit(req.user, 'assignment.no_show_reported', 'Assignment', assignment._id, { reason }),
    ]);
    return res.json({ data: assignment });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/donation-confirmation', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid assignment ID' });
    const actualDonationDate = new Date(req.body?.actualDonationDate);
    const notes = String(req.body?.notes || '').trim();
    if (!req.body?.actualDonationDate || Number.isNaN(actualDonationDate.getTime()) || actualDonationDate > new Date()) return res.status(400).json({ message: 'A valid actual donation date no later than today is required' });
    if (notes.length > 1000) return res.status(400).json({ message: 'Notes cannot exceed 1000 characters' });

    const assignment = await Assignment.findOne({ _id: req.params.id, requester: req.user._id });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!donorAccepted.includes(assignment.status) && assignment.status !== 'Donation Pending') return res.status(409).json({ message: 'Only accepted donor assignments can receive a donation confirmation' });
    if (assignment.noShowReportedAt) return res.status(409).json({ message: 'A no-show assignment cannot be marked donated' });
    const request = await BloodRequest.findOne({ _id: assignment.bloodRequest, requester: req.user._id });
    if (!request || terminalRequests.includes(request.status)) return res.status(409).json({ message: 'The blood request is no longer accepting donations' });
    const existing = await Donation.exists({ assignment: assignment._id });
    if (existing) return res.status(409).json({ message: 'A donation confirmation already exists for this assignment; request a correction instead' });

    const session = await mongoose.startSession();
    let donation;
    let updatedRequest;
    try {
      await session.withTransaction(async () => {
        const freshRequest = await BloodRequest.findOne({ _id: request._id, requester: req.user._id }).session(session);
        const freshAssignment = await Assignment.findOne({ _id: assignment._id, requester: req.user._id }).session(session);
        if (!freshRequest || !freshAssignment || !donorAccepted.includes(freshAssignment.status) || freshAssignment.noShowReportedAt) throw Object.assign(new Error('Assignment or request changed; reload and try again'), { status: 409 });
        const created = await Donation.create([{
          donor: freshAssignment.donor,
          request: freshRequest._id,
          assignment: freshAssignment._id,
          actualDonationDate,
          confirmedBy: req.user._id,
          confirmationStatus: 'Confirmed',
          notes,
        }], { session });
        donation = created[0];
        freshRequest.status = 'Coordination';
        freshRequest.fulfillmentStatus = 'Pending';
        freshRequest.fulfillmentConfirmedAt = undefined;
        freshRequest.fulfillmentConfirmedBy = undefined;
        freshRequest.completedAt = undefined;
        await freshRequest.save({ session });
        freshAssignment.status = 'Donation Confirmed';
        freshAssignment.donationStatus = 'Confirmed';
        freshAssignment.completedAt = new Date();
        await freshAssignment.save({ session });
        await Donor.updateOne(
          { _id: freshAssignment.donor },
          { $max: { lastConfirmedDonationDate: actualDonationDate } },
          { session },
        );
        updatedRequest = freshRequest;
      });
    } finally {
      await session.endSession();
    }
    const donor = await Donor.findById(assignment.donor).select('user fullName');
    await Promise.all([
      notifyAdmins({ title: 'Donation confirmed', message: `${donor?.fullName || 'A donor'} confirmed an actual donation for ${updatedRequest.requestCode}.`, category: 'Donations', request: updatedRequest._id, donor: assignment.donor, assignment: assignment._id, donation: donation._id }),
      notifyUsers([req.user._id], { title: 'Donation confirmed', message: `The actual donation for ${updatedRequest.requestCode} was recorded. Please confirm whether your requirement has been fulfilled.`, category: 'Donations', request: updatedRequest._id, donor: assignment.donor, assignment: assignment._id, donation: donation._id }),
      notifyUsers([donor?.user], { title: 'Donation confirmed', message: `Your donation record for ${updatedRequest.requestCode} is confirmed.`, category: 'Donations', request: updatedRequest._id, donor: assignment.donor, assignment: assignment._id, donation: donation._id }),
      writeAudit(req.user, 'donation.confirmed', 'Donation', donation._id, { actualDonationDate }),
    ]);
    return res.status(201).json({ data: { donation, request: updatedRequest } });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'A donation confirmation already exists for this assignment' });
    if (error?.status === 409) return res.status(409).json({ message: error.message });
    if (/Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || '')) {
      return res.status(503).json({ message: 'Donation confirmation requires MongoDB transactions. Configure the database as a replica set before confirming donations.' });
    }
    return next(error);
  }
});

router.post('/donations/:id/correction', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donation ID' });
    const donation = await Donation.findOne({ _id: req.params.id, confirmationStatus: 'Confirmed' });
    if (!donation) return res.status(404).json({ message: 'Confirmed donation not found' });
    const request = await BloodRequest.findOne({ _id: donation.request, requester: req.user._id });
    if (!request) return res.status(404).json({ message: 'Donation does not belong to one of your requests' });
    const requesterReason = String(req.body?.reason || '').trim();
    const requestedDate = req.body?.actualDonationDate ? new Date(req.body.actualDonationDate) : undefined;
    if (!requesterReason || requesterReason.length > 1000) return res.status(400).json({ message: 'A correction reason is required' });
    if (requestedDate && (Number.isNaN(requestedDate.getTime()) || requestedDate > new Date())) return res.status(400).json({ message: 'Corrected donation date must be valid and no later than today' });
    if (requestedDate === undefined) return res.status(400).json({ message: 'Provide a corrected donation date' });
    const correction = await DonationCorrection.create({
      donation: donation._id,
      request: request._id,
      requester: req.user._id,
      requestedDate,
      requesterReason,
    });
    await Assignment.updateOne({ _id: donation.assignment }, { donationStatus: 'Correction Pending' });
    await Promise.all([
      notifyAdmins({ title: 'Donation correction requested', message: `${request.requestCode}: ${requesterReason}`, category: 'Donations', request: request._id, donor: donation.donor, assignment: donation.assignment, donation: donation._id }),
      writeAudit(req.user, 'donation.correction_requested', 'Correction', correction._id, { donationId: donation._id }),
    ]);
    return res.status(201).json({ data: correction });
  } catch (error) {
    return next(error);
  }
});

router.post('/:id/complete', requireAdmin, (req, res) => res.status(410).json({ message: 'Manual completion is disabled. A requester must confirm whether an actual donation fulfilled the requirement.' }));

export default router;
