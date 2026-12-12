import express from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const [notifications, total, unread] = await Promise.all([
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
        .populate('request', 'requestCode patientName status')
        .populate('donor', 'fullName bloodGroup')
        .populate('assignment', 'status')
        .lean(),
      Notification.countDocuments({ recipient: req.user._id }),
      Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    ]);
    return res.json({ data: { notifications, pagination: { page, limit, total }, unread } });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid notification ID' });
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id, readAt: null },
      { readAt: new Date() },
      { new: true },
    );
    if (!notification) {
      const existing = await Notification.exists({ _id: req.params.id, recipient: req.user._id });
      return res.status(existing ? 200 : 404).json({ data: existing ? { _id: req.params.id, readAt: true } : null, message: existing ? 'Notification already read' : 'Notification not found' });
    }
    return res.json({ data: notification });
  } catch (error) {
    return next(error);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    const result = await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
    return res.json({ data: { updated: result.modifiedCount } });
  } catch (error) {
    return next(error);
  }
});

export default router;
