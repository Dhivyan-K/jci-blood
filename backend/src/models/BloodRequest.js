import mongoose from 'mongoose';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function excludeLegacyFields(query) {
  const projection = query.projection() || {};
  const inclusive = Object.entries(projection).some(([field, value]) => field !== '_id' && (value === 1 || value === true));
  if (!inclusive) query.select('-unitsRequired -confirmedUnits -cancelledUnits');
}

const requestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    requestCode: { type: String },
    patientName: { type: String, required: true, trim: true, maxlength: 100 },
    bloodGroup: { type: String, required: true, enum: bloodGroups },
    requiredDate: { type: Date, required: true },
    requiredTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    urgency: { type: String, required: true, enum: ['Normal', 'Urgent', 'Emergency'] },
    hospitalName: { type: String, required: true, trim: true, maxlength: 150 },
    hospitalAddress: { type: String, required: true, trim: true, maxlength: 300 },
    district: { type: String, required: true, trim: true, maxlength: 100 },
    cityArea: { type: String, required: true, trim: true, maxlength: 100 },
    contactPersonName: { type: String, required: true, trim: true, maxlength: 100 },
    contactMobileNumber: { type: String, required: true, trim: true, match: /^[0-9+\-\s]{7,15}$/ },
    relationshipToPatient: { type: String, required: true, trim: true, maxlength: 80 },
    additionalInformation: { type: String, trim: true, maxlength: 1000, default: '' },
    shareConsent: { type: Boolean, required: true, default: false },
    privacyAcknowledgement: { type: Boolean, required: true, default: false },
    status: {
      type: String,
      enum: [
        'Pending Review', 'Searching Donors', 'Donors Assigned', 'Coordination',
        'Completed', 'Rejected', 'Cancelled', 'Unfulfilled',
      ],
      default: 'Pending Review',
      index: true,
    },
    fulfillmentStatus: { type: String, enum: ['Pending', 'Not Fulfilled', 'Fulfilled'], default: 'Pending' },
    fulfillmentConfirmedAt: { type: Date },
    fulfillmentConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    completedAt: { type: Date },
    rejectionReason: { type: String, trim: true, maxlength: 1000 },
    cancellationReason: { type: String, trim: true, maxlength: 1000 },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    archiveReason: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);

requestSchema.pre(/^find/, function excludeLegacyQuantityFields() {
  excludeLegacyFields(this);
});

requestSchema.index({ requester: 1, status: 1, requiredDate: 1 });
requestSchema.index({ requestCode: 1 }, { unique: true, sparse: true });

requestSchema.pre('validate', function assignRequestCode() {
  if (!this.requestCode && this.isNew) {
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    this.requestCode = `JCI-${Date.now().toString(36).toUpperCase()}-${suffix}`;
  }
});

export default mongoose.model('BloodRequest', requestSchema);
