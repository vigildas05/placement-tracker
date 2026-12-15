const mongoose = require('mongoose');
const { STATUSES, DEFAULT_STATUS } = require('../constants/statuses');

const statusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: 100,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: 100,
    },
    jobLink: { type: String, trim: true },
    location: { type: String, trim: true, maxlength: 100 },
    stipend: { type: Number, min: [0, 'Stipend cannot be negative'] },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status' },
      default: DEFAULT_STATUS,
    },
    deadline: { type: Date },
    notes: { type: String, trim: true, maxlength: 1000 },
    statusHistory: { type: [statusEntrySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

applicationSchema.index({ user: 1, deadline: 1 });

// Single place where history is written: on create and whenever status changes.
// Controllers must use doc.save() (not findOneAndUpdate) for this hook to run.
applicationSchema.pre('save', function recordStatusChange() {
  if (this.isNew || this.isModified('status')) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
});

module.exports = mongoose.model('Application', applicationSchema);
