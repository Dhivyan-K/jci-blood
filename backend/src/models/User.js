import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 40 },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    accountStatus: { type: String, enum: ['active', 'disabled'], default: 'active', index: true },
    mobileNumber: { type: String, trim: true, default: '', match: [/^$|^[0-9+\-\s]{7,15}$/, 'Enter a valid mobile number (7–15 digits)'] },
    email: { type: String, trim: true, lowercase: true, default: '', maxlength: 120, match: [/^$|^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'] },
    address: { type: String, trim: true, default: '', maxlength: 300 },
    district: { type: String, trim: true, default: '', maxlength: 100 },
    cityArea: { type: String, trim: true, default: '', maxlength: 100 },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    deletionReason: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
