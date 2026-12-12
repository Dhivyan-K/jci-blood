import mongoose from 'mongoose';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const donorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    dateOfBirth: {
      type: Date,
      validate: { validator: (value) => !value || value <= new Date(), message: 'Date of birth cannot be in the future' },
    },
    age: { type: Number, min: 18, max: 100 },
    gender: { type: String, required: true, enum: ['Male', 'Female', 'Other', 'Prefer not to say'] },
    mobileNumber: { type: String, required: true, trim: true, match: /^[0-9+\-\s]{7,15}$/ },
    bloodGroup: { type: String, required: true, enum: bloodGroups },
    district: { type: String, required: true, trim: true, maxlength: 100 },
    cityArea: { type: String, required: true, trim: true, maxlength: 100 },
    fullAddress: { type: String, required: true, trim: true, maxlength: 300 },
    lastDonationDate: {
      type: Date,
      default: null,
      validate: {
        validator: (value) => {
          if (!value) return true;
          const endOfToday = new Date();
          endOfToday.setHours(23, 59, 59, 999);
          return value <= endOfToday;
        },
        message: 'Last donated date cannot be in the future',
      },
    },
    lastConfirmedDonationDate: { type: Date, default: null },
    assignmentRevision: { type: Number, default: 0, select: false },
    availabilityStatus: { type: String, required: true, enum: ['Available', 'Not Available'], default: 'Available' },
    profileStatus: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
    deactivatedAt: { type: Date, default: null },
    deactivationReason: { type: String, trim: true, default: '', maxlength: 500 },
    healthEligibilityDeclaration: { type: Boolean, required: true, default: false },
    shareConsent: { type: Boolean, required: true, default: false },
    privacyAcknowledgement: { type: Boolean, required: true, default: false },
  },
  { timestamps: true },
);

donorSchema.pre('validate', function validateDonorDates() {
  const now = new Date();
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  if (!this.age && !this.dateOfBirth) {
    this.invalidate('age', 'Age or date of birth is required');
  }
  if (this.dateOfBirth && this.dateOfBirth > endOfToday) {
    this.invalidate('dateOfBirth', 'Date of birth cannot be in the future');
  }
  if (this.lastDonationDate && this.lastDonationDate > endOfToday) {
    this.invalidate('lastDonationDate', 'Last donated date cannot be in the future');
  }
});

donorSchema.index({ bloodGroup: 1, district: 1, availabilityStatus: 1 });

export default mongoose.model('Donor', donorSchema);
