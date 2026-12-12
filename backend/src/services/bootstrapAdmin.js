import User from '../models/User.js';

export function readConfiguredAdmin() {
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_FULL_NAME?.trim();

  if (!username || !password || !fullName) return null;
  if (password.length < 6 || password.length > 128 || !password.trim()) return null;
  if (username.length < 3 || username.length > 40 || !/^[a-z0-9._-]+$/.test(username)) return null;
  if (fullName.length < 2 || fullName.length > 100) return null;

  return { username, password, fullName };
}

/**
 * Provisions the initial administrator from environment variables only when no
 * administrator account exists in the database. Never overwrites existing admins.
 */
export async function ensureInitialAdmin() {
  if (await User.exists({ role: 'admin' })) {
    return { created: false };
  }

  const config = readConfiguredAdmin();
  if (!config) {
    return { created: false };
  }

  const existingUser = await User.findOne({ username: config.username }).select('_id role');
  if (existingUser) {
    return { created: false };
  }

  const admin = await User.create({
    fullName: config.fullName,
    username: config.username,
    password: config.password,
    role: 'admin',
    accountStatus: 'active',
  });
  return { created: true, username: admin.username };
}
