import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    bloodRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true, index: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', required: true, index: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: [
        'Awaiting Response', 'Accepted', 'Declined', 'Alternative Proposed',
        'Alternative Accepted', 'Alternative Declined', 'Donation Pending',
        'Donation Confirmed', 'Not Donated', 'Cancelled', 'Completed',
        'Assigned', 'Proposed',
      ],
      default: 'Awaiting Response',
      index: true,
    },
    assignmentDate: { type: Date, default: Date.now },
    proposedArrivalDateTime: { type: Date },
    agreedArrivalDateTime: { type: Date },
    requesterAcceptedAlternative: { type: Boolean, default: false },
    noShowReportedAt: { type: Date },
    noShowReport: { type: String, trim: true, maxlength: 1000 },
    noShowReviewedAt: { type: Date },
    donationStatus: { type: String, enum: ['None', 'Pending Confirmation', 'Confirmed', 'Correction Pending', 'Not Donated'], default: 'None' },
    cancelledAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

assignmentSchema.index({ bloodRequest: 1, donor: 1 }, { unique: true });

export default mongoose.model('Assignment', assignmentSchema);
