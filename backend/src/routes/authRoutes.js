import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, username, password } = req.body;
    if (!fullName?.trim() || !username?.trim() || !password) {
      return res.status(400).json({ message: 'Full name, username and password are required' });
    }
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const normalizedUsername = username.trim().toLowerCase();
    if (await User.exists({ username: normalizedUsername })) {
      return res.status(409).json({ message: 'That username is already taken' });
    }

    const user = await User.create({ fullName: fullName.trim(), username: normalizedUsername, password });
    res.status(201).json({
      message: 'Account created successfully',
      data: { user: { id: user._id, fullName: user.fullName, username: user.username } },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username?.trim() || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const user = await User.findOne({ username: username.trim().toLowerCase() }).select('+password');
    if (!user || user.accountStatus !== 'active' || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Incorrect username or password' });
    }

    res.json({
      data: {
        token: signToken(user),
        user: { id: user._id, fullName: user.fullName, username: user.username, role: user.role },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', protect, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

router.get('/me', protect, (req, res) => {
  res.json({
    data: { user: { id: req.user._id, fullName: req.user.fullName, username: req.user.username, role: req.user.role } },
  });
});

export default router;
