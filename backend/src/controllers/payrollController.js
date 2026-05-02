const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');

const getPayrolls = async (req, res) => {
  try {
    const { month, year, employeeId, page = 1, limit = 10 } = req.query;
    const query = {};
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ user: req.user._id });
      if (emp) query.employee = emp._id;
    } else if (employeeId) {
      query.employee = employeeId;
    }
    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    const total = await Payroll.countDocuments(query);
    const payrolls = await Payroll.find(query)
      .populate('employee', 'name employeeId designation department')
      .populate('generatedBy', 'name')
      .sort({ year: -1, month: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    res.json({ success: true, total, payrolls });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const generatePayroll = async (req, res) => {
  try {
    const { month, year, workingDays = 26 } = req.body;
    const employees = await Employee.find({ status: 'active' });
    const results = [];
    const errors = [];
    for (const emp of employees) {
      try {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59);
        const presentCount = await Attendance.countDocuments({
          employee: emp._id, date: { $gte: startDate, $lte: endDate }, status: { $in: ['present', 'late'] },
        });
        const halfDayCount = await Attendance.countDocuments({
          employee: emp._id, date: { $gte: startDate, $lte: endDate }, status: 'half-day',
        });
        const presentDays = presentCount + halfDayCount * 0.5;
        const hra = emp.salary * 0.2;
        const transport = 1500;
        const medical = 1250;
        const pf = emp.salary * 0.12;
        const tax = emp.salary > 50000 ? emp.salary * 0.1 : 0;
        const payroll = await Payroll.findOneAndUpdate(
          { employee: emp._id, month: parseInt(month), year: parseInt(year) },
          {
            baseSalary: emp.salary,
            allowances: { hra, transport, medical, other: 0 },
            deductions: { pf, tax, other: 0 },
            workingDays: parseInt(workingDays),
            presentDays: presentDays || workingDays,
            status: 'generated',
            generatedBy: req.user._id,
          },
          { new: true, upsert: true, runValidators: true }
        );
        results.push(payroll);
      } catch (err) {
        errors.push({ employee: emp.name, error: err.message });
      }
    }
    res.json({ success: true, message: `Payroll generated for ${results.length} employees`, generated: results.length, errors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPayslip = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id)
      .populate({ path: 'employee', populate: { path: 'department', select: 'name' } });
    if (!payroll) return res.status(404).json({ success: false, message: 'Payroll record not found' });
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ user: req.user._id });
      if (!emp || payroll.employee._id.toString() !== emp._id.toString())
        return res.status(403).json({ success: false, message: 'Access denied' });
    }
    res.json({ success: true, payroll });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getPayrollOverview = async (req, res) => {
  try {
    const { year } = req.query;
    const currentYear = parseInt(year) || new Date().getFullYear();
    const overview = await Payroll.aggregate([
      { $match: { year: currentYear, status: { $in: ['generated', 'paid'] } } },
      { $group: { _id: '$month', totalNetPay: { $sum: '$netPay' }, totalGrossPay: { $sum: '$grossSalary' }, employeeCount: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, overview, year: currentYear });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getPayrolls, generatePayroll, getPayslip, getPayrollOverview };
