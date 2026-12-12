import express from 'express';
import { protect } from '../middleware/auth.js';
import User from '../models/User.js';

const router = express.Router();
router.use(protect);

router.get('/profile', (req, res) => {
  res.json({
    data: {
      id: req.user._id,
      fullName: req.user.fullName,
      username: req.user.username,
      role: req.user.role,
    },
  });
});

router.put('/profile', async (req, res, next) => {
  try {
    const { fullName, username } = req.body;
    if (!fullName?.trim()) return res.status(400).json({ message: 'Full name is required' });

    let nextUsername = req.user.username;
    if (username?.trim()) {
      nextUsername = username.trim().toLowerCase();
      if (nextUsername.length < 3) return res.status(400).json({ message: 'Username must be at least 3 characters' });
      if (await User.exists({ username: nextUsername, _id: { $ne: req.user._id } })) {
        return res.status(409).json({ message: 'That username is already taken' });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { fullName: fullName.trim(), username: nextUsername },
      { new: true, runValidators: true },
    );
    res.json({ data: { user: { id: user._id, fullName: user.fullName, username: user.username, role: user.role } } });
  } catch (error) {
    next(error);
  }
});

export default router;
