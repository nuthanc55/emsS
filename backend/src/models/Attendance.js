const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'half-day', 'on-leave'],
      required: true,
    },
    checkIn: {
      type: String, // "09:00 AM"
    },
    checkOut: {
      type: String, // "06:00 PM"
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

// Compound index to prevent duplicate records per employee per day
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
