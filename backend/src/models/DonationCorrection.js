import mongoose from 'mongoose';

function excludeLegacyFields(query) {
  const projection = query.projection() || {};
  const inclusive = Object.entries(projection).some(([field, value]) => field !== '_id' && (value === 1 || value === true));
  if (!inclusive) query.select('-requestedUnits');
}

const donationCorrectionSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true, index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    requestedDate: { type: Date, required: true },
    requesterReason: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending', index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewReason: { type: String, trim: true, maxlength: 1000 },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

donationCorrectionSchema.pre(/^find/, function excludeLegacyQuantityFields() {
  excludeLegacyFields(this);
});

export default mongoose.model('DonationCorrection', donationCorrectionSchema);
