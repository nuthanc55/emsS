const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    type: {
      type: String,
      enum: ['annual', 'sick', 'casual', 'maternity', 'paternity', 'unpaid'],
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
    },
    days: {
      type: Number,
    },
  },
  { timestamps: true }
);

// Auto-calculate days before save
leaveSchema.pre('save', function (next) {
  if (this.startDate && this.endDate) {
    const diff = Math.ceil(
      (this.endDate - this.startDate) / (1000 * 60 * 60 * 24)
    ) + 1;
    this.days = diff;
  }
  next();
});

module.exports = mongoose.model('Leave', leaveSchema);
