import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Donor from '../models/Donor.js';
import BloodRequest from '../models/BloodRequest.js';
import Assignment from '../models/Assignment.js';
import Donation from '../models/Donation.js';
import DonationCorrection from '../models/DonationCorrection.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { notifyUsers, writeAudit } from '../services/notifications.js';
import { ensureInitialAdmin } from '../services/bootstrapAdmin.js';
import { redCellCompatibility } from '../services/bloodCompatibility.js';
import { assignDonorsToRequest, AssignmentWorkflowError } from '../services/assignmentWorkflow.js';

const router = express.Router();
const ACTIVE_REQUESTS = ['Pending Review', 'Searching Donors', 'Donors Assigned', 'Coordination'];
const TERMINAL_REQUESTS = ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'];
const ACTIVE_ASSIGNMENTS = ['Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed', 'Alternative Accepted', 'Donation Pending'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const URGENCY_LEVELS = ['Normal', 'Urgent', 'Emergency'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buildRequestFilter(query) {
  const filter = {};
  if (query.archived === 'archived') filter.isArchived = true;
  else if (query.archived === 'active') filter.isArchived = { $ne: true };

  for (const [queryKey, field] of [['status', 'status'], ['bloodGroup', 'bloodGroup'], ['urgency', 'urgency'], ['district', 'district']]) {
    if (typeof query[queryKey] === 'string' && query[queryKey]) filter[field] = query[queryKey];
  }
  const search = String(query.search || '').trim().slice(0, 100);
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingUsers = await User.find({ fullName: regex }).select('_id').lean();
    filter.$or = [
      { requestCode: regex }, { patientName: regex }, { hospitalName: regex },
      { district: regex }, { cityArea: regex }, { contactPersonName: regex },
      { requester: { $in: matchingUsers.map((user) => user._id) } },
    ];
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from && !Number.isNaN(Date.parse(query.from))) filter.createdAt.$gte = new Date(query.from);
    if (query.to && !Number.isNaN(Date.parse(query.to))) filter.createdAt.$lte = new Date(query.to);
  }
  return filter;
}

async function getUserSafetySummary(userId, donorId = null) {
  const [requestCount, requesterAssignments, confirmedByCount, correctionCount, donorSafety] = await Promise.all([
    BloodRequest.countDocuments({ requester: userId }),
    Assignment.countDocuments({ requester: userId }),
    Donation.countDocuments({ confirmedBy: userId }),
    DonationCorrection.countDocuments({ requester: userId }),
    donorId ? getDonorSafetySummary(donorId) : Promise.resolve({
      activeAssignmentCount: 0,
      totalAssignmentCount: 0,
      confirmedDonationCount: 0,
      totalDonationCount: 0,
      correctionCount: 0,
    }),
  ]);
  const totalAssignmentCount = requesterAssignments + donorSafety.totalAssignmentCount;
  const totalDonationCount = confirmedByCount + donorSafety.totalDonationCount;
  const hasHistoricalRecords = Boolean(
    donorId || requestCount > 0 || totalAssignmentCount > 0 || totalDonationCount > 0 || correctionCount > 0 || donorSafety.correctionCount > 0,
  );
  return {
    hasDonorProfile: Boolean(donorId),
    requestCount,
    activeAssignmentCount: donorSafety.activeAssignmentCount,
    totalAssignmentCount,
    confirmedDonationCount: donorSafety.confirmedDonationCount,
    totalDonationCount,
    correctionCount: correctionCount + donorSafety.correctionCount,
    hasHistoricalRecords,
    canHardDelete: !hasHistoricalRecords,
  };
}

async function getDonorSafetySummary(donorId) {
  const [activeAssignmentCount, totalAssignmentCount, confirmedDonationCount, totalDonationCount, donationIds] = await Promise.all([
    Assignment.countDocuments({ donor: donorId, status: { $in: ACTIVE_ASSIGNMENTS } }),
    Assignment.countDocuments({ donor: donorId }),
    Donation.countDocuments({ donor: donorId, confirmationStatus: 'Confirmed' }),
    Donation.countDocuments({ donor: donorId }),
    Donation.find({ donor: donorId }).distinct('_id'),
  ]);
  const correctionCount = donationIds.length ? await DonationCorrection.countDocuments({ donation: { $in: donationIds } }) : 0;
  const hasHistoricalRecords = totalAssignmentCount > 0 || totalDonationCount > 0 || correctionCount > 0;
  return {
    activeAssignmentCount,
    totalAssignmentCount,
    confirmedDonationCount,
    totalDonationCount,
    correctionCount,
    hasHistoricalRecords,
    canHardDelete: activeAssignmentCount === 0 && !hasHistoricalRecords,
  };
}

async function getRequestSafetySummary(request) {
  const [confirmedDonationCount, totalDonationCount, activeAssignmentCount, totalAssignmentCount, correctionCount] = await Promise.all([
    Donation.countDocuments({ request: request._id, confirmationStatus: 'Confirmed' }),
    Donation.countDocuments({ request: request._id }),
    Assignment.countDocuments({ bloodRequest: request._id, status: { $in: ACTIVE_ASSIGNMENTS } }),
    Assignment.countDocuments({ bloodRequest: request._id }),
    DonationCorrection.countDocuments({ request: request._id }),
  ]);
  const isTerminal = TERMINAL_REQUESTS.includes(request.status);
  const canEdit = !request.isArchived && !isTerminal;
  const canApproveOrReject = !request.isArchived && request.status === 'Pending Review';
  const canCancel = !request.isArchived && ACTIVE_REQUESTS.includes(request.status);
  const canArchive = !request.isArchived && isTerminal;
  const canHardDelete = !request.isArchived && totalDonationCount === 0 && totalAssignmentCount === 0 && correctionCount === 0 && request.status !== 'Completed';
  return {
    confirmedDonationCount,
    totalDonationCount,
    activeAssignmentCount,
    totalAssignmentCount,
    correctionCount,
    canEdit,
    canApproveOrReject,
    canCancel,
    canArchive,
    canHardDelete,
  };
}

const ADMIN_LOGIN_WINDOW_MS = 60 * 1000;
const ADMIN_LOGIN_MAX_FAILURES = 10;
const loginAttempts = new Map();
function adminLoginLimit(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const recent = (loginAttempts.get(key) || []).filter((time) => now - time < ADMIN_LOGIN_WINDOW_MS);
  if (recent.length) loginAttempts.set(key, recent);
  else loginAttempts.delete(key);
  if (recent.length >= ADMIN_LOGIN_MAX_FAILURES) {
    const retryAfter = Math.max(1, Math.ceil((recent[0] + ADMIN_LOGIN_WINDOW_MS - now) / 1000));
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({ message: `Too many unsuccessful sign-in attempts. Try again in ${retryAfter} seconds.` });
  }
  return next();
}

router.post('/auth/login', adminLoginLimit, async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = req.body?.password;
    if (!username || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    await ensureInitialAdmin();
    const user = await User.findOne({ username }).select('+password');
    if (!user || user.role !== 'admin' || user.accountStatus !== 'active' || !(await user.comparePassword(password))) {
      const recent = loginAttempts.get(req.ip) || [];
      recent.push(Date.now());
      loginAttempts.set(req.ip, recent);
      return res.status(401).json({ message: 'Invalid administrator credentials' });
    }
    loginAttempts.delete(req.ip);
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    return res.json({ data: { token, user: { id: user._id, fullName: user.fullName, username: user.username, role: user.role } } });
  } catch (error) {
    return next(error);
  }
});

router.use(protect, requireAdmin);

router.get('/dashboard', async (req, res, next) => {
  try {
    const [totalUsers, totalDonors, availableDonors, totalRequests, pendingRequests, activeRequests, completedRequests, cancelledRequests, totalConfirmedDonations, emergencyRequests, recentRequests, recentUsers, recentDonors, recentDonations] = await Promise.all([
      User.countDocuments({ role: 'user', isDeleted: { $ne: true } }),
      Donor.countDocuments({ profileStatus: { $ne: 'Inactive' } }),
      Donor.aggregate([
        { $match: { availabilityStatus: 'Available', profileStatus: { $ne: 'Inactive' } } },
        { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'account' } },
        { $match: { 'account.accountStatus': 'active' } },
        { $count: 'count' },
      ]).then((rows) => rows[0]?.count || 0),
      BloodRequest.countDocuments({ isArchived: { $ne: true } }),
      BloodRequest.countDocuments({ status: 'Pending Review', isArchived: { $ne: true } }),
      BloodRequest.countDocuments({ status: { $in: ACTIVE_REQUESTS }, isArchived: { $ne: true } }),
      BloodRequest.countDocuments({ status: 'Completed', isArchived: { $ne: true } }),
      BloodRequest.countDocuments({ status: 'Cancelled', isArchived: { $ne: true } }),
      Donation.countDocuments({ confirmationStatus: 'Confirmed' }),
      BloodRequest.countDocuments({ urgency: 'Emergency', status: { $in: ACTIVE_REQUESTS }, isArchived: { $ne: true } }),
      BloodRequest.find({ isArchived: { $ne: true } }).sort({ createdAt: -1 }).limit(8).populate('requester', 'fullName username').lean(),
      User.find({ role: 'user', isDeleted: { $ne: true } }).sort({ createdAt: -1 }).limit(6).select('fullName username createdAt accountStatus').lean(),
      Donor.find({ profileStatus: { $ne: 'Inactive' } }).sort({ createdAt: -1 }).limit(6).select('fullName bloodGroup district cityArea createdAt availabilityStatus').lean(),
      Donation.find({ confirmationStatus: 'Confirmed' }).sort({ confirmationDate: -1 }).limit(6).populate('donor', 'fullName').populate('request', 'requestCode patientName').lean(),
    ]);
    const [bloodGroups, requestStatuses] = await Promise.all([
      Donor.aggregate([{ $match: { profileStatus: { $ne: 'Inactive' } } }, { $group: { _id: '$bloodGroup', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      BloodRequest.aggregate([{ $match: { isArchived: { $ne: true } } }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    ]);
    return res.json({ data: {
      stats: { totalUsers, totalDonors, availableDonors, totalRequests, pendingRequests, activeRequests, completedRequests, cancelledRequests, totalConfirmedDonations, emergencyRequests },
      recentRequests, recentUsers, recentDonors, recentDonations, bloodGroups, requestStatuses,
    } });
  } catch (error) {
    return next(error);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const query = String(req.query.search || '').trim().slice(0, 100);
    const regex = query ? new RegExp(escapeRegex(query), 'i') : null;
    const filter = { role: 'user' };
    if (req.query.status === 'active') filter.accountStatus = 'active';
    else if (req.query.status === 'disabled') { filter.accountStatus = 'disabled'; filter.isDeleted = { $ne: true }; }
    else if (req.query.status === 'deleted') filter.isDeleted = true;
    else if (req.query.status === 'inactive') filter.accountStatus = 'disabled';
    if (regex) {
      filter.$or = [
        { fullName: regex }, { username: regex }, { mobileNumber: regex },
        { email: regex }, { district: regex }, { cityArea: regex },
      ];
    }
    const [users, total] = await Promise.all([
      User.find(filter)
        .select('fullName username role accountStatus mobileNumber email address district cityArea isDeleted deletedAt deletionReason createdAt updatedAt')
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const userIds = users.map((user) => user._id);
    const [donors, requests] = await Promise.all([
      Donor.find({ user: { $in: userIds } }).select('user fullName bloodGroup district cityArea availabilityStatus profileStatus mobileNumber').lean(),
      BloodRequest.aggregate([{ $match: { requester: { $in: userIds } } }, { $group: { _id: '$requester', count: { $sum: 1 } } }]),
    ]);
    const donorByUser = new Map(donors.map((donor) => [donor.user.toString(), donor]));
    const requestCounts = new Map(requests.map((row) => [row._id.toString(), row.count]));
    return res.json({ data: { users: users.map((user) => ({
      ...user,
      donorProfile: donorByUser.get(user._id.toString()) || null,
      requestCount: requestCounts.get(user._id.toString()) || 0,
    })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    return next(error);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
    const user = await User.findOne({ _id: req.params.id, role: 'user' })
      .select('fullName username role accountStatus mobileNumber email address district cityArea isDeleted deletedAt deletionReason createdAt updatedAt')
      .lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    const donor = await Donor.findOne({ user: user._id }).lean();
    const [requests, auditHistory, safety] = await Promise.all([
      BloodRequest.find({ requester: user._id })
        .select('requestCode patientName bloodGroup status urgency hospitalName requiredDate isArchived createdAt')
        .sort({ createdAt: -1 }).lean(),
      AuditLog.find({ entityType: 'User', entityId: user._id }).populate('actor', 'fullName username').sort({ createdAt: -1 }).limit(30).lean(),
      getUserSafetySummary(user._id, donor?._id || null),
    ]);
    return res.json({ data: { user, donorProfile: donor, requests, auditHistory, safety } });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
    const user = await User.findOne({ _id: req.params.id, role: 'user' });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const body = req.body || {};
    const updates = {};
    const changes = {};

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName || '').trim();
      if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ message: 'Full name must be between 2 and 100 characters' });
      if (fullName !== user.fullName) { updates.fullName = fullName; changes.fullName = { from: user.fullName, to: fullName }; }
    }
    if (body.username !== undefined) {
      const username = String(body.username || '').trim().toLowerCase();
      if (username.length < 3 || username.length > 40 || !/^[a-z0-9._-]+$/.test(username)) {
        return res.status(400).json({ message: 'Username must be 3–40 characters using letters, numbers, dots, underscores, or hyphens' });
      }
      if (username !== user.username) {
        if (await User.exists({ username, _id: { $ne: user._id } })) return res.status(409).json({ message: 'Username is already taken' });
        updates.username = username;
        changes.username = { from: user.username, to: username };
      }
    }
    if (body.mobileNumber !== undefined) {
      const mobileNumber = String(body.mobileNumber || '').trim();
      if (mobileNumber && !/^[0-9+\-\s]{7,15}$/.test(mobileNumber)) {
        return res.status(400).json({ message: 'Mobile number must be 7–15 digits (spaces, +, - allowed)' });
      }
      if (mobileNumber !== (user.mobileNumber || '')) { updates.mobileNumber = mobileNumber; changes.mobileNumber = { from: user.mobileNumber || '', to: mobileNumber }; }
    }
    if (body.email !== undefined) {
      const email = String(body.email || '').trim().toLowerCase();
      if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        return res.status(400).json({ message: 'Enter a valid email address (maximum 120 characters)' });
      }
      if (email !== (user.email || '')) { updates.email = email; changes.email = { from: user.email || '', to: email }; }
    }
    for (const [field, maxLen, label] of [['address', 300, 'Address'], ['district', 100, 'District'], ['cityArea', 100, 'City/Area']]) {
      if (body[field] !== undefined) {
        const value = String(body[field] || '').trim();
        if (value.length > maxLen) return res.status(400).json({ message: `${label} cannot exceed ${maxLen} characters` });
        if (value !== (user[field] || '')) { updates[field] = value; changes[field] = { from: user[field] || '', to: value }; }
      }
    }
    if (body.accountStatus !== undefined) {
      if (!['active', 'disabled'].includes(body.accountStatus)) return res.status(400).json({ message: 'Account status must be active or disabled' });
      if (body.accountStatus !== user.accountStatus) {
        updates.accountStatus = body.accountStatus;
        if (body.accountStatus === 'active') {
          updates.isDeleted = false;
          updates.deletedAt = null;
          updates.deletionReason = '';
        }
        changes.accountStatus = { from: user.accountStatus, to: body.accountStatus };
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.json({ data: user });
    }
    Object.assign(user, updates);
    await user.save();
    await writeAudit(req.user, 'user.updated', 'User', user._id, { changes });
    const safeUser = user.toObject();
    delete safeUser.password;
    return res.json({ data: safeUser });
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
    const status = req.body?.status;
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    if (!['active', 'disabled'].includes(status)) return res.status(400).json({ message: 'Status must be active or disabled' });
    const updateDoc = { accountStatus: status };
    if (status === 'active') {
      updateDoc.isDeleted = false;
      updateDoc.deletedAt = null;
      updateDoc.deletionReason = '';
    }
    const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'user' }, updateDoc, { new: true, runValidators: true })
      .select('fullName username accountStatus isDeleted deletedAt');
    if (!user) return res.status(404).json({ message: 'User not found' });
    await writeAudit(req.user, `user.${status}`, 'User', user._id, reason ? { reason } : {});
    return res.json({ data: user });
  } catch (error) {
    return next(error);
  }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID' });
    const user = await User.findOne({ _id: req.params.id, role: 'user' });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const mode = req.body?.mode || 'auto';
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    const donor = await Donor.findOne({ user: user._id });
    const safety = await getUserSafetySummary(user._id, donor?._id || null);

    if (safety.hasHistoricalRecords || mode === 'soft') {
      if (mode === 'hard') {
        return res.status(409).json({
          message: 'Permanent deletion is blocked because this user has associated donor, request, assignment, donation, or correction history. Use account deactivation / soft deletion instead.',
          code: 'UNSAFE_DELETE',
          safety,
        });
      }
      user.accountStatus = 'disabled';
      user.isDeleted = true;
      user.deletedAt = new Date();
      user.deletionReason = reason || 'Soft-deleted by administrator';
      await user.save();
      if (donor && safety.activeAssignmentCount === 0 && donor.availabilityStatus !== 'Not Available') {
        donor.availabilityStatus = 'Not Available';
        await donor.save();
      }
      await writeAudit(req.user, 'user.soft_deleted', 'User', user._id, {
        reason: user.deletionReason,
        preservedRecords: safety,
      });
      return res.json({
        data: {
          action: 'soft_deleted',
          message: 'Account was soft-deleted and deactivated while preserving donor, request, donation, and audit history.',
          safety,
        },
      });
    }

    await Notification.deleteMany({ recipient: user._id });
    await User.deleteOne({ _id: user._id });
    await writeAudit(req.user, 'user.deleted', 'User', user._id, {
      username: user.username,
      fullName: user.fullName,
      reason: reason || 'Deleted unused account',
    });
    return res.json({
      data: {
        action: 'deleted',
        message: 'Unused user account permanently deleted. Audit record retained.',
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/donors', async (req, res, next) => {
  try {
    const filter = {};
    for (const [key, field] of [['bloodGroup', 'bloodGroup'], ['district', 'district'], ['availability', 'availabilityStatus'], ['profileStatus', 'profileStatus']]) {
      if (typeof req.query[key] === 'string' && req.query[key]) filter[field] = req.query[key];
    }
    const search = String(req.query.search || '').trim().slice(0, 100);
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { fullName: regex }, { mobileNumber: regex }, { bloodGroup: regex },
        { district: regex }, { cityArea: regex }, { fullAddress: regex },
      ];
    }
    const donors = await Donor.find(filter).populate('user', 'fullName username email mobileNumber address district cityArea accountStatus isDeleted').sort({ createdAt: -1 }).lean();
    const ids = donors.map((donor) => donor._id);
    const [donationGroups, assignmentGroups, history, assignmentHistory] = await Promise.all([
      Donation.aggregate([{ $match: { donor: { $in: ids }, confirmationStatus: 'Confirmed' } }, { $group: { _id: '$donor', count: { $sum: 1 }, lastDonation: { $max: '$actualDonationDate' } } }]),
      Assignment.aggregate([{ $match: { donor: { $in: ids }, status: { $in: ACTIVE_ASSIGNMENTS } } }, { $group: { _id: '$donor', count: { $sum: 1 } } }]),
      Donation.find({ donor: { $in: ids }, confirmationStatus: 'Confirmed' }).populate('request', 'requestCode patientName hospitalName bloodGroup').sort({ actualDonationDate: -1 }).lean(),
      Assignment.find({ donor: { $in: ids } }).populate('bloodRequest', 'requestCode patientName status hospitalName requiredDate').sort({ assignmentDate: -1 }).lean(),
    ]);
    const donationsByDonor = new Map(donationGroups.map((row) => [row._id.toString(), row]));
    const assignmentsByDonor = new Map(assignmentGroups.map((row) => [row._id.toString(), row.count]));
    const historyByDonor = new Map();
    for (const donation of history) {
      const key = donation.donor.toString();
      historyByDonor.set(key, [...(historyByDonor.get(key) || []), donation]);
    }
    const assignmentHistoryByDonor = new Map();
    for (const assignment of assignmentHistory) {
      const key = assignment.donor.toString();
      assignmentHistoryByDonor.set(key, [...(assignmentHistoryByDonor.get(key) || []), assignment]);
    }
    const now = Date.now();
    let mapped = donors.map((donor) => {
      const donation = donationsByDonor.get(donor._id.toString());
      const lastDonatedDate = donation?.lastDonation || null;
      const profileStatus = donor.profileStatus || 'Active';
      const accountStatus = donor.user?.accountStatus || 'disabled';
      const eligibilityKey = (profileStatus === 'Inactive' || accountStatus !== 'active')
        ? 'inactive'
        : donor.healthEligibilityDeclaration ? 'declared' : 'undeclared';
      return {
        ...donor,
        profileStatus,
        accountStatus,
        userSummary: donor.user || null,
        completedDonationCount: donation?.count || 0,
        lastDonatedDate,
        selfReportedLastDonationDate: donor.lastDonationDate || null,
        daysSinceLastDonation: lastDonatedDate ? Math.floor((now - new Date(lastDonatedDate).getTime()) / 86400000) : null,
        activeAssignmentCount: assignmentsByDonor.get(donor._id.toString()) || 0,
        donationHistory: historyByDonor.get(donor._id.toString()) || [],
        assignmentHistory: assignmentHistoryByDonor.get(donor._id.toString()) || [],
        eligibilityKey,
        eligibility: eligibilityKey === 'inactive'
          ? 'Inactive profile or account'
          : donor.healthEligibilityDeclaration
            ? 'Self-declared eligible (requires professional assessment)'
            : 'Health eligibility not declared',
      };
    });
    if (['declared', 'undeclared', 'inactive'].includes(req.query.eligibility)) {
      mapped = mapped.filter((item) => item.eligibilityKey === req.query.eligibility);
    }
    return res.json({ data: mapped });
  } catch (error) {
    return next(error);
  }
});

router.get('/donors/ranking', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().slice(0, 100);
    const donorFilter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchingUsers = await User.find({ $or: [{ fullName: regex }, { username: regex }] }).select('_id').lean();
      donorFilter.$or = [
        { fullName: regex }, { bloodGroup: regex }, { district: regex }, { cityArea: regex },
        { user: { $in: matchingUsers.map((user) => user._id) } },
      ];
    }

    const [donors, donationCounts] = await Promise.all([
      Donor.find(donorFilter).populate('user', 'username').select('fullName bloodGroup district cityArea user').lean(),
      Donation.aggregate([
        { $match: { confirmationStatus: 'Confirmed' } },
        { $group: { _id: '$donor', count: { $sum: 1 }, mostRecentDonationDate: { $max: '$actualDonationDate' } } },
      ]),
    ]);
    const countsByDonor = new Map(donationCounts.map((item) => [item._id.toString(), item]));
    let ranking = donors.map((donor) => {
      const summary = countsByDonor.get(donor._id.toString());
      return {
        _id: donor._id,
        fullName: donor.fullName,
        username: donor.user?.username || '',
        bloodGroup: donor.bloodGroup,
        district: donor.district,
        confirmedDonationCount: summary?.count || 0,
        mostRecentDonationDate: summary?.mostRecentDonationDate || null,
      };
    });
    if (req.query.showAll !== 'true') ranking = ranking.filter((donor) => donor.confirmedDonationCount > 0);
    ranking.sort((left, right) => (
      right.confirmedDonationCount - left.confirmedDonationCount
      || (new Date(right.mostRecentDonationDate || 0).getTime() - new Date(left.mostRecentDonationDate || 0).getTime())
      || left.fullName.localeCompare(right.fullName)
    ));
    if (req.query.limit === '10') ranking = ranking.slice(0, 10);
    return res.json({ data: ranking.map((donor, index) => ({ ...donor, rank: index + 1 })) });
  } catch (error) {
    return next(error);
  }
});

router.get('/donors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const donor = await Donor.findById(req.params.id).populate('user', 'fullName username email mobileNumber address district cityArea accountStatus isDeleted').lean();
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    const [donationHistory, assignmentHistory, auditHistory, safety] = await Promise.all([
      Donation.find({ donor: donor._id }).populate('request', 'requestCode patientName hospitalName bloodGroup').sort({ actualDonationDate: -1 }).lean(),
      Assignment.find({ donor: donor._id }).populate('bloodRequest', 'requestCode patientName status hospitalName requiredDate').sort({ assignmentDate: -1 }).lean(),
      AuditLog.find({ entityType: 'Donor', entityId: donor._id }).populate('actor', 'fullName username').sort({ createdAt: -1 }).limit(30).lean(),
      getDonorSafetySummary(donor._id),
    ]);
    const confirmedDonations = donationHistory.filter((item) => item.confirmationStatus === 'Confirmed');
    const lastDonatedDate = confirmedDonations[0]?.actualDonationDate || null;
    return res.json({
      data: {
        donor: {
          ...donor,
          profileStatus: donor.profileStatus || 'Active',
          accountStatus: donor.user?.accountStatus || 'disabled',
          completedDonationCount: confirmedDonations.length,
          lastDonatedDate,
          selfReportedLastDonationDate: donor.lastDonationDate || null,
          daysSinceLastDonation: lastDonatedDate ? Math.floor((Date.now() - new Date(lastDonatedDate).getTime()) / 86400000) : null,
          activeAssignmentCount: safety.activeAssignmentCount,
        },
        donationHistory,
        assignmentHistory,
        auditHistory,
        safety,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/donors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const donor = await Donor.findById(req.params.id).populate('user', 'accountStatus');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });

    const body = req.body || {};

    const updates = {};
    const changes = {};
    if (body.lastDonationDate !== undefined) {
      if (body.lastDonationDate === '' || body.lastDonationDate === null) {
        if (donor.lastDonationDate) {
          updates.lastDonationDate = null;
          changes.lastDonationDate = { from: donor.lastDonationDate, to: null, source: 'self_reported' };
        }
      } else {
        const parsed = new Date(body.lastDonationDate);
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);
        if (Number.isNaN(parsed.getTime()) || parsed > endOfToday) {
          return res.status(400).json({ message: 'Self-reported last donated date must be a valid date no later than today' });
        }
        const prevIso = donor.lastDonationDate ? new Date(donor.lastDonationDate).toISOString().slice(0, 10) : null;
        const nextIso = parsed.toISOString().slice(0, 10);
        if (prevIso !== nextIso) {
          updates.lastDonationDate = parsed;
          changes.lastDonationDate = { from: donor.lastDonationDate || null, to: parsed, source: 'self_reported' };
        }
      }
    }
    if (body.fullName !== undefined) {
      const fullName = String(body.fullName || '').trim();
      if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
      if (fullName !== donor.fullName) { updates.fullName = fullName; changes.fullName = { from: donor.fullName, to: fullName }; }
    }
    if (body.dateOfBirth !== undefined) {
      if (!body.dateOfBirth) {
        if (donor.dateOfBirth) { updates.dateOfBirth = undefined; changes.dateOfBirth = { from: donor.dateOfBirth, to: null }; }
      } else {
        const dob = new Date(body.dateOfBirth);
        if (Number.isNaN(dob.getTime()) || dob > new Date()) return res.status(400).json({ message: 'Date of birth must be a valid date not in the future' });
        updates.dateOfBirth = dob;
        changes.dateOfBirth = { from: donor.dateOfBirth, to: dob };
      }
    }
    if (body.age !== undefined) {
      if (body.age === '' || body.age === null) {
        if (donor.age !== undefined) { updates.age = undefined; changes.age = { from: donor.age, to: null }; }
      } else {
        const age = Number(body.age);
        if (!Number.isInteger(age) || age < 18 || age > 100) return res.status(400).json({ message: 'Age must be a whole number between 18 and 100' });
        if (age !== donor.age) { updates.age = age; changes.age = { from: donor.age, to: age }; }
      }
    }
    const nextAge = updates.age !== undefined ? updates.age : donor.age;
    const nextDob = updates.dateOfBirth !== undefined ? updates.dateOfBirth : donor.dateOfBirth;
    if (!nextAge && !nextDob) return res.status(400).json({ message: 'Age or date of birth is required' });

    if (body.gender !== undefined) {
      if (!GENDERS.includes(body.gender)) return res.status(400).json({ message: 'Select a valid gender option' });
      if (body.gender !== donor.gender) { updates.gender = body.gender; changes.gender = { from: donor.gender, to: body.gender }; }
    }
    if (body.mobileNumber !== undefined) {
      const mobileNumber = String(body.mobileNumber || '').trim();
      if (!/^[0-9+\-\s]{7,15}$/.test(mobileNumber)) return res.status(400).json({ message: 'Mobile number must be 7–15 digits' });
      if (mobileNumber !== donor.mobileNumber) { updates.mobileNumber = mobileNumber; changes.mobileNumber = { from: donor.mobileNumber, to: mobileNumber }; }
    }
    if (body.bloodGroup !== undefined) {
      if (!BLOOD_GROUPS.includes(body.bloodGroup)) return res.status(400).json({ message: 'Select a valid blood group' });
      if (body.bloodGroup !== donor.bloodGroup) { updates.bloodGroup = body.bloodGroup; changes.bloodGroup = { from: donor.bloodGroup, to: body.bloodGroup }; }
    }
    for (const [field, maxLen, label] of [['district', 100, 'District'], ['cityArea', 100, 'City/Area'], ['fullAddress', 300, 'Address']]) {
      if (body[field] !== undefined) {
        const value = String(body[field] || '').trim();
        if (!value || value.length > maxLen) return res.status(400).json({ message: `${label} is required (maximum ${maxLen} characters)` });
        if (value !== donor[field]) { updates[field] = value; changes[field] = { from: donor[field], to: value }; }
      }
    }
    if (body.availabilityStatus !== undefined) {
      if (!['Available', 'Not Available'].includes(body.availabilityStatus)) return res.status(400).json({ message: 'Invalid availability status' });
      if (body.availabilityStatus === 'Available' && (donor.profileStatus === 'Inactive' || donor.user?.accountStatus !== 'active')) {
        return res.status(409).json({ message: 'Cannot set availability to Available while the donor profile or user account is inactive' });
      }
      if (body.availabilityStatus !== donor.availabilityStatus) { updates.availabilityStatus = body.availabilityStatus; changes.availabilityStatus = { from: donor.availabilityStatus, to: body.availabilityStatus }; }
    }
    for (const flag of ['healthEligibilityDeclaration', 'shareConsent', 'privacyAcknowledgement']) {
      if (body[flag] !== undefined) {
        if (typeof body[flag] !== 'boolean') return res.status(400).json({ message: `${flag} must be a boolean` });
        if (body[flag] !== donor[flag]) { updates[flag] = body[flag]; changes[flag] = { from: donor[flag], to: body[flag] }; }
      }
    }

    if (Object.keys(updates).length === 0) return res.json({ data: donor });
    Object.assign(donor, updates);
    await donor.save();
    await writeAudit(req.user, 'donor.updated', 'Donor', donor._id, {
      changes,
      ...(body.reason ? { reason: String(body.reason).trim().slice(0, 500) } : {}),
    });
    return res.json({ data: donor });
  } catch (error) {
    return next(error);
  }
});

router.patch('/donors/:id/last-donation-correction', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const donor = await Donor.findById(req.params.id);
    if (!donor) return res.status(404).json({ message: 'Donor not found' });

    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 4 || reason.length > 1000) {
      return res.status(400).json({ message: 'An audit reason of 4–1000 characters is required to adjust last donation date' });
    }
    const rawDate = req.body?.lastDonationDate;
    const confirmedDonations = await Donation.find({ donor: donor._id, confirmationStatus: 'Confirmed' }).sort({ actualDonationDate: -1 });

    if (confirmedDonations.length > 0) {
      if (!rawDate) return res.status(400).json({ message: 'Confirmed donation records cannot be cleared silently; provide a valid corrected date' });
      const parsedDate = new Date(rawDate);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate > new Date()) {
        return res.status(400).json({ message: 'Corrected donation date must be valid and no later than today' });
      }
      const targetDonation = req.body?.donationId
        ? confirmedDonations.find((item) => item._id.toString() === String(req.body.donationId))
        : confirmedDonations[0];
      if (!targetDonation) return res.status(404).json({ message: 'Target confirmed donation record not found for this donor' });

      const previousDate = targetDonation.actualDonationDate;
      const correction = await DonationCorrection.create({
        donation: targetDonation._id,
        request: targetDonation.request,
        requester: req.user._id,
        requestedDate: parsedDate,
        requesterReason: reason,
        status: 'Approved',
        reviewedBy: req.user._id,
        reviewReason: reason,
        reviewedAt: new Date(),
      });
      targetDonation.correctionHistory.push({
        correction: correction._id,
        previousDate,
        nextDate: parsedDate,
        reviewedBy: req.user._id,
        reason,
        reviewedAt: new Date(),
      });
      targetDonation.actualDonationDate = parsedDate;
      await targetDonation.save();

      await Promise.all([
        notifyUsers([donor.user], {
          title: 'Donation date updated via audited correction',
          message: `An administrator recorded an audited donation date correction (${parsedDate.toLocaleDateString()}): ${reason}`,
          category: 'Donations',
          request: targetDonation.request,
          donor: donor._id,
          donation: targetDonation._id,
        }),
        writeAudit(req.user, 'donor.last_donation_date_corrected', 'Donor', donor._id, {
          donationId: targetDonation._id,
          correctionId: correction._id,
          previousDate,
          nextDate: parsedDate,
          reason,
        }),
      ]);
      return res.json({ data: { donor, correction } });
    }

    const previousDate = donor.lastDonationDate || null;
    let parsedDate = null;
    if (rawDate) {
      parsedDate = new Date(rawDate);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate > new Date()) {
        return res.status(400).json({ message: 'Last donation date must be valid and no later than today' });
      }
    }
    donor.lastDonationDate = parsedDate;
    await donor.save();
    await writeAudit(req.user, 'donor.last_donation_date_corrected', 'Donor', donor._id, {
      previousDate,
      nextDate: parsedDate,
      reason,
      source: 'self_reported_profile',
    });
    return res.json({ data: { donor } });
  } catch (error) {
    return next(error);
  }
});

router.patch('/donors/:id/availability', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const availabilityStatus = req.body?.availabilityStatus;
    if (!['Available', 'Not Available'].includes(availabilityStatus)) return res.status(400).json({ message: 'Invalid availability status' });
    const donor = await Donor.findById(req.params.id).populate('user', 'accountStatus');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    if (availabilityStatus === 'Available' && (donor.profileStatus === 'Inactive' || donor.user?.accountStatus !== 'active')) {
      return res.status(409).json({ message: 'Cannot mark an inactive donor profile or disabled user account as Available' });
    }
    const previous = donor.availabilityStatus;
    donor.availabilityStatus = availabilityStatus;
    await donor.save();
    await writeAudit(req.user, 'donor.availability_updated', 'Donor', donor._id, { previous, availabilityStatus });
    return res.json({ data: donor });
  } catch (error) {
    return next(error);
  }
});

router.patch('/donors/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const status = req.body?.status;
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    if (!['Active', 'Inactive'].includes(status)) return res.status(400).json({ message: 'Donor profile status must be Active or Inactive' });
    const donor = await Donor.findById(req.params.id).populate('user', 'accountStatus');
    if (!donor) return res.status(404).json({ message: 'Donor not found' });

    if (status === 'Inactive') {
      const activeAssignmentCount = await Assignment.countDocuments({ donor: donor._id, status: { $in: ACTIVE_ASSIGNMENTS } });
      if (activeAssignmentCount > 0) {
        return res.status(409).json({
          message: `This donor has ${activeAssignmentCount} active assignment(s). Resolve or cancel active assignments before deactivating this donor profile.`,
          code: 'ACTIVE_ASSIGNMENTS',
          activeAssignmentCount,
        });
      }
      donor.profileStatus = 'Inactive';
      donor.availabilityStatus = 'Not Available';
      donor.deactivatedAt = new Date();
      donor.deactivationReason = reason || 'Deactivated by administrator';
    } else {
      donor.profileStatus = 'Active';
      donor.deactivatedAt = null;
      donor.deactivationReason = '';
    }
    await donor.save();
    await writeAudit(req.user, `donor.${status.toLowerCase()}`, 'Donor', donor._id, reason ? { reason } : {});
    return res.json({ data: donor });
  } catch (error) {
    return next(error);
  }
});

router.delete('/donors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donor ID' });
    const donor = await Donor.findById(req.params.id);
    if (!donor) return res.status(404).json({ message: 'Donor not found' });
    const mode = req.body?.mode || 'auto';
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    const safety = await getDonorSafetySummary(donor._id);

    if (safety.activeAssignmentCount > 0) {
      return res.status(409).json({
        message: `Cannot delete or deactivate donor while ${safety.activeAssignmentCount} active assignment(s) remain open. Resolve or cancel active assignments first.`,
        code: 'ACTIVE_ASSIGNMENTS',
        safety,
      });
    }

    if (safety.hasHistoricalRecords || mode === 'deactivate') {
      if (mode === 'hard') {
        return res.status(409).json({
          message: 'Permanent deletion is blocked because this donor has confirmed donation or assignment history. Deactivate the donor profile instead.',
          code: 'UNSAFE_DELETE',
          safety,
        });
      }
      donor.profileStatus = 'Inactive';
      donor.availabilityStatus = 'Not Available';
      donor.deactivatedAt = new Date();
      donor.deactivationReason = reason || 'Deactivated by administrator';
      await donor.save();
      await writeAudit(req.user, 'donor.deactivated', 'Donor', donor._id, {
        reason: donor.deactivationReason,
        preservedRecords: safety,
      });
      return res.json({
        data: {
          action: 'deactivated',
          message: 'Donor profile was deactivated while preserving all donation, assignment, and audit records.',
          safety,
        },
      });
    }

    await Donor.deleteOne({ _id: donor._id });
    await writeAudit(req.user, 'donor.deleted', 'Donor', donor._id, {
      fullName: donor.fullName,
      bloodGroup: donor.bloodGroup,
      userId: donor.user,
      reason: reason || 'Deleted unused donor profile',
    });
    return res.json({
      data: {
        action: 'deleted',
        message: 'Unused donor profile permanently deleted. User account and audit record preserved.',
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/requests', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const filter = await buildRequestFilter(req.query);
    const [requests, total] = await Promise.all([
      BloodRequest.find(filter).populate('requester', 'fullName username').sort({ urgency: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      BloodRequest.countDocuments(filter),
    ]);
    const requestIds = requests.map((request) => request._id);
    const [assignmentCounts, totalAssignmentCounts, donations] = await Promise.all([
      Assignment.aggregate([{ $match: { bloodRequest: { $in: requestIds }, status: { $nin: ['Cancelled', 'Declined', 'Alternative Declined'] } } }, { $group: { _id: '$bloodRequest', count: { $sum: 1 } } }]),
      Assignment.aggregate([{ $match: { bloodRequest: { $in: requestIds } } }, { $group: { _id: '$bloodRequest', count: { $sum: 1 } } }]),
      Donation.aggregate([
        { $match: { request: { $in: requestIds } } },
        { $group: { _id: '$request', totalCount: { $sum: 1 }, confirmedCount: { $sum: { $cond: [{ $eq: ['$confirmationStatus', 'Confirmed'] }, 1, 0] } } } },
      ]),
    ]);
    const assignmentByRequest = new Map(assignmentCounts.map((row) => [row._id.toString(), row.count]));
    const totalAssignmentsByRequest = new Map(totalAssignmentCounts.map((row) => [row._id.toString(), row.count]));
    const donationByRequest = new Map(donations.map((row) => [row._id.toString(), row]));
    return res.json({ data: { requests: requests.map((request) => {
      const donationCounts = donationByRequest.get(request._id.toString()) || { totalCount: 0, confirmedCount: 0 };
      const totalAssignmentCount = totalAssignmentsByRequest.get(request._id.toString()) || 0;
      return {
        ...request,
        confirmedDonationCount: donationCounts.confirmedCount,
        assignedDonorCount: assignmentByRequest.get(request._id.toString()) || 0,
        totalAssignmentCount,
        canHardDelete: !request.isArchived && donationCounts.totalCount === 0 && totalAssignmentCount === 0 && request.status !== 'Completed',
      };
    }), pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    return next(error);
  }
});

router.get('/requests/export-data', async (req, res, next) => {
  try {
    const filter = await buildRequestFilter(req.query);
    const requests = await BloodRequest.find(filter)
      .populate('requester', 'fullName username email mobileNumber address district cityArea accountStatus')
      .populate('fulfillmentConfirmedBy', 'fullName username')
      .populate('archivedBy', 'fullName username')
      .sort({ urgency: -1, createdAt: -1 })
      .lean();
    const requestIds = requests.map((request) => request._id);
    const [assignments, donations, timeline, corrections] = requestIds.length ? await Promise.all([
      Assignment.find({ bloodRequest: { $in: requestIds } })
        .populate({ path: 'donor', select: 'fullName bloodGroup district cityArea availabilityStatus profileStatus shareConsent mobileNumber', populate: { path: 'user', select: 'accountStatus' } })
        .sort({ assignmentDate: -1 })
        .lean(),
      Donation.find({ request: { $in: requestIds } })
        .populate('donor', 'fullName bloodGroup')
        .populate('assignment', 'status')
        .sort({ actualDonationDate: -1 })
        .lean(),
      AuditLog.find({ entityType: 'Request', entityId: { $in: requestIds } })
        .populate('actor', 'fullName username')
        .sort({ createdAt: -1 })
        .lean(),
      DonationCorrection.find({ request: { $in: requestIds } })
        .populate('requester', 'fullName username')
        .populate('reviewedBy', 'fullName username')
        .sort({ createdAt: -1 })
        .lean(),
    ]) : [[], [], [], []];
    const safeAssignments = assignments.map((assignment) => ({
      ...assignment,
      donor: assignment.donor ? {
        _id: assignment.donor._id,
        fullName: assignment.donor.fullName,
        bloodGroup: assignment.donor.bloodGroup,
        district: assignment.donor.district,
        cityArea: assignment.donor.cityArea,
        availabilityStatus: assignment.donor.availabilityStatus,
        profileStatus: assignment.donor.profileStatus || 'Active',
        shareConsent: assignment.donor.shareConsent,
        ...(assignment.donor.shareConsent ? { mobileNumber: assignment.donor.mobileNumber } : {}),
        accountStatus: assignment.donor.user?.accountStatus,
      } : null,
    }));
    return res.json({ data: { requests, assignments: safeAssignments, donations, timeline, corrections } });
  } catch (error) {
    return next(error);
  }
});

router.get('/requests/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const request = await BloodRequest.findById(req.params.id)
      .populate('requester', 'fullName username email mobileNumber address district cityArea accountStatus')
      .populate('fulfillmentConfirmedBy', 'fullName username')
      .populate('archivedBy', 'fullName username')
      .lean();
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    const [assignments, donations, timeline, safety, corrections] = await Promise.all([
      Assignment.find({ bloodRequest: request._id }).populate({ path: 'donor', populate: { path: 'user', select: 'accountStatus' } }).sort({ assignmentDate: -1 }).lean(),
      Donation.find({ request: request._id }).populate('donor', 'fullName bloodGroup').populate('assignment', 'status').sort({ confirmationDate: -1 }).lean(),
      AuditLog.find({ entityType: 'Request', entityId: request._id }).sort({ createdAt: -1 }).populate('actor', 'fullName username').lean(),
      getRequestSafetySummary(request),
      DonationCorrection.find({ request: request._id }).populate('requester', 'fullName username').populate('reviewedBy', 'fullName username').sort({ createdAt: -1 }).lean(),
    ]);
    return res.json({ data: {
      request: { ...request, confirmedDonationCount: safety.confirmedDonationCount },
      assignments: assignments.map((item) => ({ ...item, donor: item.donor ? {
        _id: item.donor._id,
        fullName: item.donor.fullName,
        bloodGroup: item.donor.bloodGroup,
        district: item.donor.district,
        cityArea: item.donor.cityArea,
        availabilityStatus: item.donor.availabilityStatus,
        profileStatus: item.donor.profileStatus || 'Active',
        shareConsent: item.donor.shareConsent,
        ...(item.donor.shareConsent ? { mobileNumber: item.donor.mobileNumber } : {}),
        accountStatus: item.donor.user?.accountStatus,
      } : null })),
      donations,
      timeline,
      corrections,
      safety,
    } });
  } catch (error) {
    return next(error);
  }
});

router.patch('/requests/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    if (request.isArchived || TERMINAL_REQUESTS.includes(request.status)) {
      return res.status(409).json({ message: 'Closed or archived blood requests cannot be edited' });
    }

    const safety = await getRequestSafetySummary(request);
    const body = req.body || {};
    const reason = String(body.reason || '').trim().slice(0, 1000);
    const updates = {};
    const changes = {};

    for (const [field, maxLen, label] of [
      ['patientName', 100, 'Patient name'],
      ['hospitalName', 150, 'Hospital name'],
      ['hospitalAddress', 300, 'Hospital address'],
      ['district', 100, 'District'],
      ['cityArea', 100, 'City/Area'],
      ['contactPersonName', 100, 'Contact person'],
      ['relationshipToPatient', 80, 'Relationship to patient'],
    ]) {
      if (body[field] !== undefined) {
        const value = String(body[field] || '').trim();
        if (!value || value.length > maxLen) return res.status(400).json({ message: `${label} is required (maximum ${maxLen} characters)` });
        if (value !== request[field]) { updates[field] = value; changes[field] = { from: request[field], to: value }; }
      }
    }

    if (body.additionalInformation !== undefined) {
      const value = String(body.additionalInformation || '').trim();
      if (value.length > 1000) return res.status(400).json({ message: 'Additional information cannot exceed 1000 characters' });
      if (value !== (request.additionalInformation || '')) { updates.additionalInformation = value; changes.additionalInformation = { from: request.additionalInformation || '', to: value }; }
    }

    if (body.contactMobileNumber !== undefined) {
      const value = String(body.contactMobileNumber || '').trim();
      if (!/^[0-9+\-\s]{7,15}$/.test(value)) return res.status(400).json({ message: 'Contact number must be 7–15 digits' });
      if (value !== request.contactMobileNumber) { updates.contactMobileNumber = value; changes.contactMobileNumber = { from: request.contactMobileNumber, to: value }; }
    }

    if (body.urgency !== undefined) {
      if (!URGENCY_LEVELS.includes(body.urgency)) return res.status(400).json({ message: 'Select a valid urgency level' });
      if (body.urgency !== request.urgency) { updates.urgency = body.urgency; changes.urgency = { from: request.urgency, to: body.urgency }; }
    }

    if (body.requiredTime !== undefined) {
      const value = String(body.requiredTime || '').trim();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return res.status(400).json({ message: 'Required time must be in HH:MM 24-hour format' });
      if (value !== request.requiredTime) { updates.requiredTime = value; changes.requiredTime = { from: request.requiredTime, to: value }; }
    }

    if (body.requiredDate !== undefined) {
      const parsed = new Date(body.requiredDate);
      if (Number.isNaN(parsed.getTime())) return res.status(400).json({ message: 'Required date is invalid' });
      if (parsed.toISOString().slice(0, 10) !== new Date(request.requiredDate).toISOString().slice(0, 10)) {
        updates.requiredDate = parsed;
        changes.requiredDate = { from: request.requiredDate, to: parsed };
      }
    }

    if (body.bloodGroup !== undefined) {
      if (!BLOOD_GROUPS.includes(body.bloodGroup)) return res.status(400).json({ message: 'Select a valid blood group' });
      if (body.bloodGroup !== request.bloodGroup) {
        if (safety.confirmedDonationCount > 0 || safety.totalDonationCount > 0) {
          return res.status(409).json({ message: 'Cannot change blood group after donations have been recorded for this request' });
        }
        if (safety.activeAssignmentCount > 0 && reason.length < 4) {
          return res.status(400).json({ message: 'Provide an audit reason (at least 4 characters) when changing blood group with active assignments' });
        }
        updates.bloodGroup = body.bloodGroup;
        changes.bloodGroup = { from: request.bloodGroup, to: body.bloodGroup };
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.json({ data: request.toObject() });
    }

    Object.assign(request, updates);
    await request.save();
    await writeAudit(req.user, 'request.updated', 'Request', request._id, {
      changes,
      ...(reason ? { reason } : {}),
    });
    return res.json({ data: request.toObject() });
  } catch (error) {
    return next(error);
  }
});

router.patch('/requests/:id/review', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const { decision, reason } = req.body || {};
    if (!['approve', 'reject'].includes(decision)) return res.status(400).json({ message: 'Decision must be approve or reject' });
    if (decision === 'reject' && (!String(reason || '').trim() || String(reason).trim().length > 1000)) return res.status(400).json({ message: 'A rejection reason is required (maximum 1000 characters)' });
    const request = await BloodRequest.findOne({ _id: req.params.id, status: 'Pending Review', isArchived: { $ne: true } });
    if (!request) return res.status(409).json({ message: 'Only non-archived requests pending review can be approved or rejected' });
    request.status = decision === 'approve' ? 'Searching Donors' : 'Rejected';
    request.rejectionReason = decision === 'reject' ? String(reason).trim() : undefined;
    await request.save();
    const title = decision === 'approve' ? 'Blood request approved' : 'Blood request not approved';
    const message = decision === 'approve' ? 'Your request is approved and donor coordination has started.' : `Your request was not approved: ${request.rejectionReason}`;
    await Promise.all([
      notifyUsers([request.requester], { title, message, category: 'Requests', request: request._id }),
      writeAudit(req.user, `request.${decision === 'approve' ? 'approved' : 'rejected'}`, 'Request', request._id, decision === 'reject' ? { reason: request.rejectionReason } : {}),
    ]);
    return res.json({ data: request });
  } catch (error) {
    return next(error);
  }
});

router.patch('/requests/:id/cancel', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 4 || reason.length > 1000) {
      return res.status(400).json({ message: 'A cancellation reason of 4–1000 characters is required' });
    }
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    if (request.isArchived || ['Completed', 'Rejected', 'Cancelled', 'Unfulfilled'].includes(request.status)) {
      return res.status(409).json({ message: 'This request cannot be cancelled in its current state' });
    }

    request.status = 'Cancelled';
    request.cancellationReason = reason;
    await request.save();

    const activeAssignments = await Assignment.find({ bloodRequest: request._id, status: { $in: ACTIVE_ASSIGNMENTS } }).populate('donor', 'user');
    if (activeAssignments.length > 0) {
      await Assignment.updateMany(
        { _id: { $in: activeAssignments.map((item) => item._id) } },
        { status: 'Cancelled', cancelledAt: new Date() },
      );
    }
    const donorUserIds = activeAssignments.map((item) => item.donor?.user).filter(Boolean);
    await Promise.all([
      notifyUsers([request.requester], {
        title: 'Blood request cancelled by admin',
        message: `${request.requestCode}: ${reason}`,
        category: 'Requests',
        request: request._id,
      }),
      notifyUsers(donorUserIds, {
        title: 'Assignment cancelled',
        message: `Request ${request.requestCode} was cancelled by an administrator: ${reason}`,
        category: 'Assignments',
        request: request._id,
      }),
      writeAudit(req.user, 'request.cancelled_by_admin', 'Request', request._id, { reason }),
    ]);
    return res.json({ data: request });
  } catch (error) {
    return next(error);
  }
});

router.patch('/requests/:id/archive', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 4 || reason.length > 1000) {
      return res.status(400).json({ message: 'An archive reason of 4–1000 characters is required' });
    }
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    if (request.isArchived) return res.status(409).json({ message: 'This request is already archived' });
    if (!TERMINAL_REQUESTS.includes(request.status)) {
      return res.status(409).json({ message: 'Cancel or complete an active request before archiving it' });
    }
    request.isArchived = true;
    request.archivedAt = new Date();
    request.archivedBy = req.user._id;
    request.archiveReason = reason;
    await request.save();
    await writeAudit(req.user, 'request.archived', 'Request', request._id, { reason });
    return res.json({ data: request });
  } catch (error) {
    return next(error);
  }
});

router.delete('/requests/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    const reason = String(req.body?.reason || '').trim().slice(0, 500);
    const safety = await getRequestSafetySummary(request);

    if (!safety.canHardDelete) {
      return res.status(409).json({
        message: 'Permanent deletion is blocked because this request has assignments, confirmed donations, correction history, or is completed/archived. Cancel or archive the request instead.',
        code: 'UNSAFE_DELETE',
        safety,
      });
    }

    await BloodRequest.deleteOne({ _id: request._id });
    await writeAudit(req.user, 'request.deleted', 'Request', request._id, {
      requestCode: request.requestCode,
      patientName: request.patientName,
      bloodGroup: request.bloodGroup,
      status: request.status,
      reason: reason || 'Deleted uncoordinated request',
    });
    return res.json({
      data: {
        action: 'deleted',
        message: 'Blood request permanently deleted. Audit record retained.',
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.patch('/assignments/:id/cancel', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid assignment ID' });
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 4 || reason.length > 1000) {
      return res.status(400).json({ message: 'A cancellation reason of 4–1000 characters is required' });
    }
    const assignment = await Assignment.findById(req.params.id).populate('donor', 'user fullName').populate('bloodRequest', 'requestCode requester');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (!ACTIVE_ASSIGNMENTS.includes(assignment.status)) {
      return res.status(409).json({ message: 'Only active assignments can be cancelled; confirmed donations are preserved' });
    }
    assignment.status = 'Cancelled';
    assignment.cancelledAt = new Date();
    await assignment.save();
    await Promise.all([
      notifyUsers([assignment.donor?.user, assignment.requester], {
        title: 'Donor assignment cancelled by admin',
        message: `Assignment for ${assignment.bloodRequest?.requestCode || 'blood request'} was cancelled: ${reason}`,
        category: 'Assignments',
        request: assignment.bloodRequest?._id,
        donor: assignment.donor?._id,
        assignment: assignment._id,
      }),
      writeAudit(req.user, 'assignment.cancelled_by_admin', 'Assignment', assignment._id, { reason, requestId: assignment.bloodRequest?._id, donorId: assignment.donor?._id }),
      assignment.bloodRequest?._id
        ? writeAudit(req.user, 'request.assignment_cancelled', 'Request', assignment.bloodRequest._id, { assignmentId: assignment._id, donorName: assignment.donor?.fullName, reason })
        : Promise.resolve(),
    ]);
    return res.json({ data: assignment });
  } catch (error) {
    return next(error);
  }
});

router.get('/requests/:id/matching-donors', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID' });
    const request = await BloodRequest.findById(req.params.id).lean();
    if (!request) return res.status(404).json({ message: 'Blood request not found' });
    if (request.isArchived || !ACTIVE_REQUESTS.includes(request.status)) return res.status(409).json({ message: 'This request is not open for donor matching' });
    const donors = await Donor.find({})
      .populate('user', 'accountStatus')
      .sort({ availabilityStatus: 1, district: 1, fullName: 1 }).lean();
    const [activeAssignments, previousAssignments, donationGroups] = await Promise.all([
      Assignment.find({ donor: { $in: donors.map((donor) => donor._id) }, status: { $in: ACTIVE_ASSIGNMENTS } }).select('donor bloodRequest status').lean(),
      Assignment.find({ donor: { $in: donors.map((donor) => donor._id) }, bloodRequest: request._id }).select('donor').lean(),
      Donation.aggregate([{ $match: { donor: { $in: donors.map((donor) => donor._id) }, confirmationStatus: 'Confirmed' } }, { $group: { _id: '$donor', count: { $sum: 1 }, lastDonation: { $max: '$actualDonationDate' } } }]),
    ]);
    const assignmentsByDonor = new Map();
    for (const assignment of activeAssignments) {
      const key = assignment.donor.toString();
      const current = assignmentsByDonor.get(key) || { count: 0, alreadyAssigned: false };
      current.count += 1;
      assignmentsByDonor.set(key, current);
    }
    const previouslyAssignedDonors = new Set(previousAssignments.map((assignment) => assignment.donor.toString()));
    const donationsByDonor = new Map(donationGroups.map((item) => [item._id.toString(), item]));
    const requestDistrict = request.district.trim().toLocaleLowerCase();
    return res.json({ data: donors.map((donor) => {
      const assignments = assignmentsByDonor.get(donor._id.toString()) || { count: 0 };
      const alreadyAssigned = previouslyAssignedDonors.has(donor._id.toString());
      const donation = donationsByDonor.get(donor._id.toString());
      const compatible = redCellCompatibility(donor.bloodGroup, request.bloodGroup);
      const sameDistrict = donor.district.trim().toLocaleLowerCase() === requestDistrict;
      const available = donor.profileStatus !== 'Inactive'
        && donor.availabilityStatus === 'Available'
        && donor.user?.accountStatus === 'active';
      const eligibilityDeclared = donor.healthEligibilityDeclaration === true;
      const hasConflictingActiveAssignment = assignments.count > 0;
      const priorityGroup = sameDistrict && compatible === 'Compatible' ? 1 : sameDistrict ? 2 : 3;
      return {
        _id: donor._id,
        fullName: donor.fullName,
        bloodGroup: donor.bloodGroup,
        district: donor.district,
        cityArea: donor.cityArea,
        ...(donor.shareConsent ? { mobileNumber: donor.mobileNumber } : {}),
        contactSharingConsent: Boolean(donor.shareConsent),
        availabilityStatus: donor.availabilityStatus,
        eligibilityStatus: !eligibilityDeclared
          ? 'Health declaration missing'
          : hasConflictingActiveAssignment
            ? 'Conflicting active assignment'
            : available ? 'Initial screening passed; clinical review required' : 'Unavailable or inactive',
        bloodGroupCompatibility: compatible,
        priorityGroup,
        lastDonatedDate: donation?.lastDonation || null,
        selfReportedLastDonationDate: donor.lastDonationDate || null,
        daysSinceLastDonation: donation?.lastDonation ? Math.floor((Date.now() - new Date(donation.lastDonation).getTime()) / 86400000) : null,
        activeAssignmentCount: assignments.count,
        alreadyAssigned,
        hasConflictingActiveAssignment,
        eligibleForSelection: available && eligibilityDeclared && !alreadyAssigned && !hasConflictingActiveAssignment && compatible === 'Compatible',
        warnings: [
          !available ? 'Donor or account is not available' : null,
          !eligibilityDeclared ? 'Donor has not completed the health eligibility declaration' : null,
          alreadyAssigned ? 'Already assigned to this request' : null,
          hasConflictingActiveAssignment ? 'Has another active assignment' : null,
          compatible === 'Incompatible' ? 'Not compatible for preliminary red-cell matching' : null,
          compatible === 'Unverified' ? 'Blood-group compatibility is unverified' : null,
          'Final eligibility, compatibility, and crossmatching require qualified medical professionals',
          !donor.shareConsent ? 'Contact number is hidden because contact-sharing consent was not granted' : null,
        ].filter(Boolean),
      };
    }) });
  } catch (error) {
    return next(error);
  }
});

router.post('/requests/:id/assignments', async (req, res, next) => {
  try {
    const assignments = await assignDonorsToRequest({
      requestId: req.params.id,
      donorIds: req.body?.donorIds,
      admin: req.user,
    });
    return res.status(201).json({ data: assignments });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ message: 'A selected donor has already been assigned to this request' });
    if (error instanceof AssignmentWorkflowError) return res.status(error.status).json({ message: error.message });
    if (/Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || '')) {
      return res.status(503).json({ message: 'Donor assignment requires MongoDB transactions. Configure the database as a replica set before assigning donors.' });
    }
    return next(error);
  }
});

router.get('/corrections', async (req, res, next) => {
  try {
    const status = ['Pending', 'Approved', 'Rejected'].includes(req.query.status) ? req.query.status : undefined;
    const filter = { requestedDate: { $type: 'date' }, ...(status ? { status } : {}) };
    const corrections = await DonationCorrection.find(filter)
      .populate('donation')
      .populate('request', 'requestCode patientName')
      .populate('requester', 'fullName username')
      .sort({ createdAt: -1 }).lean();
    return res.json({ data: corrections });
  } catch (error) {
    return next(error);
  }
});

router.patch('/corrections/:id/review', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid correction ID' });
    const { decision, reason } = req.body || {};
    if (!['approve', 'reject'].includes(decision) || !String(reason || '').trim()) return res.status(400).json({ message: 'Choose approve or reject and provide a review reason' });
    let correction;
    let donorId;
    let requestId;
    let donationId;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        correction = await DonationCorrection.findOne({ _id: req.params.id, status: 'Pending' }).session(session);
        if (!correction) throw Object.assign(new Error('Pending correction not found or already reviewed'), { status: 409 });
        const donation = await Donation.findById(correction.donation).session(session);
        if (!donation || donation.confirmationStatus !== 'Confirmed') throw Object.assign(new Error('Donation is no longer available for correction'), { status: 409 });
        if (!correction.requestedDate) throw Object.assign(new Error('This legacy correction has no donation date to review'), { status: 409 });
        const request = await BloodRequest.findById(correction.request).session(session);
        if (!request) throw Object.assign(new Error('Related request not found'), { status: 404 });

        if (decision === 'approve') {
          const nextDate = correction.requestedDate;
          donation.correctionHistory.push({
            correction: correction._id,
            previousDate: donation.actualDonationDate,
            nextDate,
            reviewedBy: req.user._id,
            reason: String(reason).trim(),
            reviewedAt: new Date(),
          });
          donation.actualDonationDate = nextDate;
          await donation.save({ session });
          const latestConfirmedDonation = await Donation.aggregate([
            { $match: { donor: donation.donor, confirmationStatus: 'Confirmed' } },
            { $group: { _id: null, date: { $max: '$actualDonationDate' } } },
          ]).session(session);
          await Donor.updateOne(
            { _id: donation.donor },
            { $set: { lastConfirmedDonationDate: latestConfirmedDonation[0]?.date || null } },
            { session },
          );
        }

        correction.status = decision === 'approve' ? 'Approved' : 'Rejected';
        correction.reviewedBy = req.user._id;
        correction.reviewReason = String(reason).trim();
        correction.reviewedAt = new Date();
        await correction.save({ session });
        await Assignment.updateOne(
          { _id: donation.assignment },
          { donationStatus: 'Confirmed' },
          { session },
        );
        donorId = donation.donor;
        requestId = request._id;
        donationId = donation._id;
      });
    } finally {
      await session.endSession();
    }
    const donorProfile = await Donor.findById(donorId).select('user');
    await Promise.all([
      notifyUsers([correction.requester, donorProfile?.user], {
        title: `Donation correction ${correction.status.toLowerCase()}`,
        message: `An administrator reviewed your donation correction: ${correction.reviewReason}`,
        category: 'Donations',
        request: requestId,
        donor: donorId,
        donation: donationId,
      }),
      writeAudit(req.user, `donation_correction.${correction.status.toLowerCase()}`, 'Correction', correction._id, { reason: correction.reviewReason }),
    ]);
    return res.json({ data: correction });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ message: error.message });
    if (/Transaction numbers are only allowed|replica set|mongos/i.test(error?.message || '')) {
      return res.status(503).json({ message: 'Donation correction review requires MongoDB transactions. Configure the database as a replica set before reviewing corrections.' });
    }
    return next(error);
  }
});

router.get('/activity', async (req, res, next) => {
  try {
    const items = await AuditLog.find().populate('actor', 'fullName username').sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ data: items });
  } catch (error) {
    return next(error);
  }
});

router.get('/settings', async (req, res) => {
  res.json({ data: { id: req.user._id, fullName: req.user.fullName, username: req.user.username, role: req.user.role } });
});

router.patch('/settings', async (req, res, next) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const username = String(req.body?.username || '').trim().toLowerCase();
    if (fullName.length < 2 || fullName.length > 100) return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
    if (username.length < 3 || username.length > 40 || !/^[a-z0-9._-]+$/.test(username)) return res.status(400).json({ message: 'Username must be 3–40 characters and use letters, numbers, dots, underscores or hyphens' });
    if (await User.exists({ username, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'Username is already taken' });
    const admin = await User.findByIdAndUpdate(req.user._id, { fullName, username }, { new: true, runValidators: true }).select('fullName username role');
    await writeAudit(req.user, 'admin.profile_updated', 'Admin', admin._id);
    return res.json({ data: admin });
  } catch (error) {
    return next(error);
  }
});

router.patch('/settings/password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ message: 'Provide the current password and a new password of 6–128 characters' });
    }
    if (typeof confirmPassword !== 'string' || confirmPassword !== newPassword) {
      return res.status(400).json({ message: 'New password and confirmation do not match' });
    }
    const admin = await User.findById(req.user._id).select('+password');
    if (!admin || !(await admin.comparePassword(currentPassword))) return res.status(400).json({ message: 'Current password is incorrect' });
    admin.password = newPassword;
    await admin.save();
    await writeAudit(req.user, 'admin.password_changed', 'Admin', admin._id);
    return res.json({ message: 'Password changed successfully' });
  } catch (error) {
    return next(error);
  }
});

export default router;
