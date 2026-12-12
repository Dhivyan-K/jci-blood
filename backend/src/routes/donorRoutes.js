import express from 'express';
import { protect } from '../middleware/auth.js';
import Donor from '../models/Donor.js';
import Assignment from '../models/Assignment.js';
import BloodRequest from '../models/BloodRequest.js';
import Donation from '../models/Donation.js';

const router = express.Router();
router.use(protect);

router.get('/me', async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.json({ data: null });
    const [donations, assignments] = await Promise.all([
      Donation.find({ donor: donor._id, confirmationStatus: 'Confirmed' }).sort({ actualDonationDate: -1 }).populate('request', 'requestCode patientName bloodGroup').lean(),
      Assignment.find({ donor: donor._id, status: { $in: ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'] } }).countDocuments(),
    ]);
    const lastConfirmedDonationDate = donor.lastConfirmedDonationDate || donations[0]?.actualDonationDate || null;
    return res.json({ data: {
      ...donor.toObject(),
      lastDonationDate: donor.lastDonationDate || null,
      lastConfirmedDonationDate,
      daysSinceLastDonation: lastConfirmedDonationDate ? Math.floor((Date.now() - new Date(lastConfirmedDonationDate).getTime()) / 86400000) : null,
      completedDonationCount: donations.length,
      activeAssignmentCount: assignments,
      donations,
    } });
  } catch (error) {
    return next(error);
  }
});

function parseOptionalPastDate(rawValue, label) {
  if (rawValue === undefined) return { provided: false, value: undefined };
  if (rawValue === null || rawValue === '') return { provided: true, value: null };
  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `${label} must be a valid date` };
  }
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  if (parsed > endOfToday) {
    return { error: `${label} cannot be in the future` };
  }
  return { provided: true, value: parsed };
}

function donorUpdates(body, user) {
  const allowed = [
    'dateOfBirth', 'age', 'gender', 'mobileNumber', 'bloodGroup', 'district',
    'cityArea', 'fullAddress', 'lastDonationDate', 'availabilityStatus',
    'healthEligibilityDeclaration', 'shareConsent', 'privacyAcknowledgement',
  ];
  return {
    fullName: user.fullName,
    ...Object.fromEntries(
      allowed
        .filter((key) => body[key] !== undefined)
        .map((key) => [key, body[key]]),
    ),
  };
}

function validateDonorConsents(body) {
  return body.healthEligibilityDeclaration === true
    && body.shareConsent === true
    && body.privacyAcknowledgement === true;
}

router.post('/', async (req, res, next) => {
  try {
    if (await Donor.exists({ user: req.user._id })) {
      return res.status(409).json({ message: 'A donor profile already exists for this account' });
    }

    if (!validateDonorConsents(req.body)) {
      return res.status(400).json({ message: 'Health eligibility, contact sharing consent and privacy acknowledgement are required' });
    }

    const lastDateCheck = parseOptionalPastDate(req.body.lastDonationDate, 'Last donated date');
    if (lastDateCheck.error) return res.status(400).json({ message: lastDateCheck.error });

    const updates = donorUpdates(req.body, req.user);
    if (lastDateCheck.provided) updates.lastDonationDate = lastDateCheck.value;

    const donor = await Donor.create({
      ...updates,
      user: req.user._id,
    });
    res.status(201).json({ data: donor });
  } catch (error) {
    next(error);
  }
});

router.put('/me', async (req, res, next) => {
  try {
    if (!req.body.age && !req.body.dateOfBirth) {
      return res.status(400).json({ message: 'Age or date of birth is required' });
    }
    if (!validateDonorConsents(req.body)) {
      return res.status(400).json({ message: 'Health eligibility, contact sharing consent and privacy acknowledgement are required' });
    }

    const lastDateCheck = parseOptionalPastDate(req.body.lastDonationDate, 'Last donated date');
    if (lastDateCheck.error) return res.status(400).json({ message: lastDateCheck.error });

    const updates = donorUpdates(req.body, req.user);
    if (lastDateCheck.provided) updates.lastDonationDate = lastDateCheck.value;
    let donor;
    try {
      donor = await Donor.findOneAndUpdate(
        { user: req.user._id },
        { $set: updates, $setOnInsert: { user: req.user._id } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
    } catch (error) {
      if (error?.code !== 11000) throw error;
      donor = await Donor.findOneAndUpdate(
        { user: req.user._id },
        { $set: updates },
        { new: true, runValidators: true },
      );
      if (!donor) throw error;
    }
    res.json({ data: donor });
  } catch (error) {
    next(error);
  }
});

router.patch('/availability', async (req, res, next) => {
  try {
    if (!['Available', 'Not Available'].includes(req.body.availabilityStatus)) {
      return res.status(400).json({ message: 'Availability must be Available or Not Available' });
    }
    const existing = await Donor.findOne({ user: req.user._id });
    if (!existing) return res.status(404).json({ message: 'Donor profile not found' });
    if (existing.profileStatus === 'Inactive') {
      return res.status(409).json({ message: 'This donor profile is currently inactive. Contact an administrator to reactivate it.' });
    }
    existing.availabilityStatus = req.body.availabilityStatus;
    await existing.save();
    res.json({ data: existing });
  } catch (error) {
    next(error);
  }
});

router.get('/assignments', async (req, res, next) => {
  try {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) return res.json({ data: [] });
  const assignments = await Assignment.find({ donor: donor._id })
    .populate({ path: 'bloodRequest', select: 'requestCode patientName bloodGroup requiredDate requiredTime urgency hospitalName hospitalAddress district cityArea status shareConsent contactPersonName contactMobileNumber' })
    .sort({ updatedAt: -1 });
  const data = assignments.map((assignment) => {
    const request = assignment.bloodRequest;
    const canShare = request?.shareConsent && ['Accepted', 'Alternative Accepted', 'Donation Pending'].includes(assignment.status);
    const safeRequest = request?.toObject();
    if (safeRequest && !canShare) {
      delete safeRequest.contactPersonName;
      delete safeRequest.contactMobileNumber;
      delete safeRequest.hospitalAddress;
    }
    return { ...assignment.toObject(), bloodRequest: safeRequest };
  });
  return res.json({ data });
  } catch (error) {
    return next(error);
  }
});

router.get('/donations', async (req, res, next) => {
  try {
  const donor = await Donor.findOne({ user: req.user._id });
  if (!donor) return res.json({ data: [] });
  const donations = await Donation.find({ donor: donor._id, confirmationStatus: 'Confirmed' })
    .populate({ path: 'request', select: 'requestCode patientName bloodGroup hospitalName requiredDate' })
    .sort({ actualDonationDate: -1 });
  return res.json({ data: donations });
  } catch (error) {
    return next(error);
  }
});

export default router;
