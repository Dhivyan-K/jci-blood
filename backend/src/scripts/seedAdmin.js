import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { connectDatabase } from '../config/db.js';

const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_FULL_NAME?.trim();

if (!username || !password || !fullName) {
  console.error('ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_FULL_NAME are required to provision an administrator.');
  process.exit(1);
}
if (password.length < 6 || password.length > 128 || !password.trim()) {
  console.error('ADMIN_PASSWORD must contain 6–128 characters.');
  process.exit(1);
}
if (username.length < 3 || username.length > 40 || !/^[a-z0-9._-]+$/.test(username)) {
  console.error('ADMIN_USERNAME must be 3–40 characters and use letters, numbers, dots, underscores or hyphens.');
  process.exit(1);
}
if (fullName.length < 2 || fullName.length > 100) {
  console.error('ADMIN_FULL_NAME must contain 2–100 characters.');
  process.exit(1);
}

try {
  await connectDatabase();
  const existing = await User.findOne({ username }).select('+password');
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error('The configured username belongs to a non-admin account. Choose a different ADMIN_USERNAME.');
    }
    existing.fullName = fullName;
    existing.password = password;
    existing.accountStatus = 'active';
    await existing.save();
    console.log(`Administrator account updated for username "${username}".`);
  } else {
    await User.create({ fullName, username, password, role: 'admin', accountStatus: 'active' });
    console.log(`Administrator account provisioned for username "${username}".`);
  }
} catch (error) {
  console.error(`Administrator provisioning failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
