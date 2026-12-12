import express from 'express';
import mongoose from 'mongoose';
import { protect } from '../middleware/auth.js';
import BloodRequest from '../models/BloodRequest.js';
import Assignment from '../models/Assignment.js';
import Donation from '../models/Donation.js';
import { notifyAdmins, notifyUsers, writeAudit } from '../services/notifications.js';

const router = express.Router();
router.use(protect);

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

router.post('/', async (req, res, next) => {
  try {
    const body = req.body;
    if (body.shareConsent !== true || body.privacyAcknowledgement !== true) {
      return res.status(400).json({ message: 'Sharing consent and privacy acknowledgement are required' });
    }
    if (new Date(body.requiredDate) < startOfToday()) {
      return res.status(400).json({ message: 'Required date cannot be in the past' });
    }

    const allowed = [
      'patientName', 'bloodGroup', 'requiredDate', 'requiredTime', 'urgency',
      'hospitalName', 'hospitalAddress', 'district', 'cityArea', 'contactPersonName',
      'contactMobileNumber', 'relationshipToPatient', 'additionalInformation',
      'shareConsent', 'privacyAcknowledgement',
    ];
    const requestDetails = Object.fromEntries(allowed
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]));
    const bloodRequest = await BloodRequest.create({
      ...requestDetails,
      requester: req.user._id,
      status: 'Pending Review',
    });
    await Promise.all([
      notifyAdmins({
        title: 'New blood request',
        message: `${bloodRequest.requestCode}: ${bloodRequest.patientName} · ${bloodRequest.bloodGroup} · ${bloodRequest.urgency}`,
        category: 'Requests',
        request: bloodRequest._id,
      }),
      writeAudit(req.user, 'request.created', 'Request', bloodRequest._id),
    ]);
    res.status(201).json({ data: bloodRequest });
  } catch (error) {
    next(error);
  }
});

router.get('/mine', async (req, res, next) => {
  try {
    const requests = await BloodRequest.find({ requester: req.user._id }).sort({ createdAt: -1 }).lean();
    const ids = requests.map((request) => request._id);
    const donationGroups = await Donation.aggregate([
      { $match: { request: { $in: ids }, confirmationStatus: 'Confirmed' } },
      { $group: { _id: '$request', count: { $sum: 1 } } },
    ]);
    const byRequest = new Map(donationGroups.map((item) => [item._id.toString(), item.count]));
    res.json({ data: requests.map((request) => ({
      ...request,
      confirmedDonationCount: byRequest.get(request._id.toString()) || 0,
      fulfillmentStatus: request.fulfillmentStatus || (request.status === 'Completed' ? 'Fulfilled' : 'Pending'),
    })) });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const bloodRequest = await BloodRequest.findOne({ _id: req.params.id, requester: req.user._id }).lean();
    if (!bloodRequest) return res.status(404).json({ message: 'Blood request not found' });

    const [assignments, donations] = await Promise.all([Assignment.find({ bloodRequest: bloodRequest._id })
    .populate({ path: 'donor', populate: { path: 'user', select: 'fullName username' } })
    .sort({ createdAt: -1 }), Donation.find({ request: bloodRequest._id, confirmationStatus: 'Confirmed' }).sort({ confirmationDate: -1 })]);

    const safeAssignments = assignments.map((assignment) => {
    const donor = assignment.donor;
    const mayShareDonorContact = donor?.shareConsent === true;
    return {
      _id: assignment._id,
      status: assignment.status,
      assignmentDate: assignment.assignmentDate,
      proposedArrivalDateTime: assignment.proposedArrivalDateTime,
      agreedArrivalDateTime: assignment.agreedArrivalDateTime,
      requesterAcceptedAlternative: assignment.requesterAcceptedAlternative,
      cancelledAt: assignment.cancelledAt,
      completedAt: assignment.completedAt,
      donationStatus: assignment.donationStatus,
      noShowReportedAt: assignment.noShowReportedAt,
      updatedAt: assignment.updatedAt,
      donor: {
        _id: donor?._id,
        fullName: donor?.fullName,
        bloodGroup: donor?.bloodGroup,
        district: donor?.district,
        cityArea: donor?.cityArea,
        availabilityStatus: donor?.availabilityStatus,
        ...(mayShareDonorContact ? { mobileNumber: donor.mobileNumber } : {}),
      },
    };
  });

    res.json({ data: {
      request: {
        ...bloodRequest,
        confirmedDonationCount: donations.length,
        fulfillmentStatus: bloodRequest.fulfillmentStatus || (bloodRequest.status === 'Completed' ? 'Fulfilled' : 'Pending'),
      },
      assignments: safeAssignments,
      donations,
    } });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const bloodRequest = await BloodRequest.findOne({ _id: req.params.id, requester: req.user._id });
    if (!bloodRequest) return res.status(404).json({ message: 'Blood request not found' });
    if (bloodRequest.isArchived || ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'].includes(bloodRequest.status)) {
      return res.status(400).json({ message: 'A closed or archived request cannot be updated' });
    }

    const allowed = [
      'patientName', 'bloodGroup', 'requiredDate', 'requiredTime', 'urgency',
      'hospitalName', 'hospitalAddress', 'district', 'cityArea', 'contactPersonName',
      'contactMobileNumber', 'relationshipToPatient', 'additionalInformation',
    ];
    const updates = Object.fromEntries(allowed.map((key) => [key, req.body[key]]).filter(([, value]) => value !== undefined));
    if (updates.requiredDate && new Date(updates.requiredDate) < startOfToday()) {
      return res.status(400).json({ message: 'Required date cannot be in the past' });
    }

    const updated = await BloodRequest.findOneAndUpdate(
      { _id: bloodRequest._id, requester: req.user._id },
      updates,
      { new: true, runValidators: true },
    );
    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const reason = String(req.body?.reason || '').trim();
    if (!reason || reason.length > 1000) return res.status(400).json({ message: 'A cancellation reason is required (maximum 1000 characters)' });
    const bloodRequest = await BloodRequest.findOne({ _id: req.params.id, requester: req.user._id });
    if (!bloodRequest) return res.status(404).json({ message: 'Blood request not found' });
    if (['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'].includes(bloodRequest.status)) {
      return res.status(409).json({ message: 'This request cannot be cancelled in its current state' });
    }
    bloodRequest.status = 'Cancelled';
    bloodRequest.cancellationReason = reason;
    await bloodRequest.save();
    await Assignment.updateMany(
      { bloodRequest: bloodRequest._id, status: { $nin: ['Cancelled', 'Completed', 'Donation Confirmed'] } },
      { status: 'Cancelled', cancelledAt: new Date() },
    );
    await Promise.all([
      notifyAdmins({ title: 'Requester cancelled blood request', message: `${bloodRequest.requestCode}: ${reason}`, category: 'Requests', request: bloodRequest._id }),
      writeAudit(req.user, 'request.cancelled', 'Request', bloodRequest._id, { reason }),
    ]);
    res.json({ data: bloodRequest });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/fulfillment', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    if (typeof req.body?.fulfilled !== 'boolean') return res.status(400).json({ message: 'Choose whether the blood requirement has been fulfilled' });
    const fulfilled = req.body.fulfilled;
    const session = await mongoose.startSession();
    let bloodRequest;
    let confirmedDonationCount = 0;
    let donorUserIds = [];
    try {
      await session.withTransaction(async () => {
        bloodRequest = await BloodRequest.findOne({ _id: req.params.id, requester: req.user._id }).session(session);
        if (!bloodRequest) throw Object.assign(new Error('Blood request not found'), { status: 404 });
        if (bloodRequest.isArchived || ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'].includes(bloodRequest.status)) {
          throw Object.assign(new Error('This request cannot be updated in its current state'), { status: 409 });
        }
        confirmedDonationCount = await Donation.countDocuments({
          request: bloodRequest._id,
          confirmationStatus: 'Confirmed',
        }).session(session);
        if (confirmedDonationCount === 0) {
          throw Object.assign(new Error('A confirmed actual donation is required before deciding whether the requirement is fulfilled'), { status: 409 });
        }

        bloodRequest.fulfillmentStatus = fulfilled ? 'Fulfilled' : 'Not Fulfilled';
        bloodRequest.fulfillmentConfirmedAt = new Date();
        bloodRequest.fulfillmentConfirmedBy = req.user._id;
        bloodRequest.status = fulfilled ? 'Completed' : 'Coordination';
        bloodRequest.completedAt = fulfilled ? new Date() : undefined;
        await bloodRequest.save({ session });

        if (fulfilled) {
          const activeAssignments = await Assignment.find({
            bloodRequest: bloodRequest._id,
            status: { $in: ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'] },
          }).populate('donor', 'user').session(session);
          donorUserIds = activeAssignments.map((item) => item.donor?.user).filter(Boolean);
          await Assignment.updateMany(
            { _id: { $in: activeAssignments.map((item) => item._id) } },
            { status: 'Cancelled', cancelledAt: new Date() },
            { session },
          );
        }
      });
    } finally {
      await session.endSession();
    }

    await Promise.all([
      notifyAdmins({
        title: fulfilled ? 'Requester confirmed requirement fulfilled' : 'Requester needs further donor coordination',
        message: fulfilled
          ? `${bloodRequest.requestCode}: the requester confirmed the blood requirement is fulfilled.`
          : `${bloodRequest.requestCode}: the requester confirmed the requirement is not yet fulfilled; the request remains active.`,
        category: 'Requests',
        request: bloodRequest._id,
      }),
      ...(fulfilled ? [notifyUsers(donorUserIds, {
        title: 'Blood request completed',
        message: `Request ${bloodRequest.requestCode} is complete. Any remaining active assignment has been cancelled.`,
        category: 'Assignments',
        request: bloodRequest._id,
      })] : []),
      writeAudit(req.user, 'request.fulfillment_confirmed', 'Request', bloodRequest._id, {
        fulfilled,
        confirmedDonationCount,
      }),
    ]);
    return res.json({ data: bloodRequest });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    if (/Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || '')) {
      return res.status(503).json({ message: 'Fulfillment confirmation requires MongoDB transactions. Configure the database as a replica set before confirming request fulfillment.' });
    }
    return next(error);
  }
});

export default router;
