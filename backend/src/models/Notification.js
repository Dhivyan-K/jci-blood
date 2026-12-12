import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    category: { type: String, enum: ['Requests', 'Donors', 'Assignments', 'Donations', 'System'], required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', default: null },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', default: null },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', default: null },
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', default: null },
    readAt: { type: Date, default: null },
    dedupeKey: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
  },
  { timestamps: true },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, dedupeKey: 1 }, { unique: true, sparse: true });

export default mongoose.model('Notification', notificationSchema);
