const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// @desc    Get attendance records
// @route   GET /api/attendance
// @access  Private
const getAttendance = async (req, res) => {
  try {
    const { employeeId, month, year, page = 1, limit = 30 } = req.query;

    const query = {};

    // If requesting as employee, only show own records
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ user: req.user._id });
      if (emp) query.employee = emp._id;
    } else if (employeeId) {
      query.employee = employeeId;
    }

    // Filter by month/year
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0, 23, 59, 59);
      query.date = { $gte: start, $lte: end };
    }

    const total = await Attendance.countDocuments(query);
    const records = await Attendance.find(query)
      .populate('employee', 'name employeeId department')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, total, records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark / update attendance
// @route   POST /api/attendance
// @access  Private (Admin, HR)
const markAttendance = async (req, res) => {
  try {
    const { employee, date, status, checkIn, checkOut, notes } = req.body;

    // Upsert: update if exists, else create
    const record = await Attendance.findOneAndUpdate(
      { employee, date: new Date(date) },
      { status, checkIn, checkOut, notes },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(201).json({ success: true, record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get monthly attendance report
// @route   GET /api/attendance/report
// @access  Private
const getMonthlyReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const report = await Attendance.aggregate([
      { $match: { date: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: '$employee',
          present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
          halfDay: { $sum: { $cond: [{ $eq: ['$status', 'half-day'] }, 1, 0] } },
          onLeave: { $sum: { $cond: [{ $eq: ['$status', 'on-leave'] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employee',
        },
      },
      { $unwind: '$employee' },
      {
        $lookup: {
          from: 'departments',
          localField: 'employee.department',
          foreignField: '_id',
          as: 'department',
        },
      },
      { $unwind: { path: '$department', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          employeeId: '$employee.employeeId',
          name: '$employee.name',
          department: '$department.name',
          present: 1,
          absent: 1,
          late: 1,
          halfDay: 1,
          onLeave: 1,
          total: 1,
        },
      },
    ]);

    res.json({ success: true, report, month, year });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get today's attendance summary
// @route   GET /api/attendance/today
// @access  Private (Admin, HR)
const getTodayStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const stats = await Attendance.aggregate([
      { $match: { date: { $gte: today, $lt: tomorrow } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalEmployees = await Employee.countDocuments({ status: 'active' });
    const result = { present: 0, absent: 0, late: 0, 'half-day': 0, 'on-leave': 0 };
    stats.forEach((s) => { result[s._id] = s.count; });

    res.json({ success: true, stats: result, totalEmployees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAttendance, markAttendance, getMonthlyReport, getTodayStats };
