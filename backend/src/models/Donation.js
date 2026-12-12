import mongoose from 'mongoose';

function excludeLegacyFields(query) {
  const projection = query.projection() || {};
  const inclusive = Object.entries(projection).some(([field, value]) => field !== '_id' && (value === 1 || value === true));
  if (!inclusive) query.select('-confirmedUnits -correctionHistory.previousUnits -correctionHistory.nextUnits');
}

const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', required: true, index: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true, index: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true, unique: true },
    actualDonationDate: { type: Date, required: true },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    confirmationDate: { type: Date, default: Date.now },
    confirmationStatus: { type: String, enum: ['Pending', 'Confirmed', 'Voided'], default: 'Pending', index: true },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    correctionHistory: [{
      correction: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationCorrection' },
      previousDate: Date,
      nextDate: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String, trim: true, maxlength: 1000 },
      reviewedAt: Date,
    }],
  },
  { timestamps: true },
);

donationSchema.pre(/^find/, function excludeLegacyQuantityFields() {
  excludeLegacyFields(this);
});

donationSchema.index({ donor: 1, actualDonationDate: -1 });
donationSchema.index({ request: 1, confirmationStatus: 1 });

export default mongoose.model('Donation', donationSchema);
