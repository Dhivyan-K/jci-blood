import Notification from '../models/Notification.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';

export async function notifyUsers(recipientIds, notification, options = {}) {
  const recipients = [...new Set(recipientIds.map((id) => id?.toString()).filter(Boolean))];
  if (!recipients.length) return [];
  return Notification.insertMany(
    recipients.map((recipient) => ({ ...notification, recipient })),
    { ordered: false, ...(options.session ? { session: options.session } : {}) },
  );
}

export async function notifyAdmins(notification, options = {}) {
  const admins = await User.find({ role: 'admin', accountStatus: 'active' }).select('_id').lean();
  return notifyUsers(admins.map((admin) => admin._id), notification, options);
}

export async function writeAudit(actor, action, entityType, entityId, details = {}, options = {}) {
  const entry = new AuditLog({
    actor: actor._id || actor,
    action,
    entityType,
    entityId,
    details,
  });
  return entry.save(options.session ? { session: options.session } : {});
}
