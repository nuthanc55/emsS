const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    month: {
      type: Number, // 1–12
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    baseSalary: {
      type: Number,
      required: true,
    },
    allowances: {
      hra: { type: Number, default: 0 },      // House Rent Allowance
      transport: { type: Number, default: 0 },
      medical: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },
    deductions: {
      pf: { type: Number, default: 0 },        // Provident Fund
      tax: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },
    grossSalary: {
      type: Number,
    },
    netPay: {
      type: Number,
    },
    workingDays: {
      type: Number,
      default: 26,
    },
    presentDays: {
      type: Number,
      default: 26,
    },
    status: {
      type: String,
      enum: ['draft', 'generated', 'paid'],
      default: 'draft',
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Compound index: one payroll per employee per month/year
payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

// Auto-calculate gross and net pay
payrollSchema.pre('save', function (next) {
  const totalAllowances =
    (this.allowances.hra || 0) +
    (this.allowances.transport || 0) +
    (this.allowances.medical || 0) +
    (this.allowances.other || 0);

  const totalDeductions =
    (this.deductions.pf || 0) +
    (this.deductions.tax || 0) +
    (this.deductions.other || 0);

  // Pro-rate salary based on attendance
  const effectiveSalary = this.workingDays > 0
    ? (this.baseSalary / this.workingDays) * this.presentDays
    : this.baseSalary;

  this.grossSalary = parseFloat((effectiveSalary + totalAllowances).toFixed(2));
  this.netPay = parseFloat((this.grossSalary - totalDeductions).toFixed(2));
  next();
});

module.exports = mongoose.model('Payroll', payrollSchema);
