const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
// @access  Private (Admin, HR)
const getDashboardStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [
      totalEmployees,
      totalDepartments,
      presentToday,
      pendingLeaves,
      recentEmployees,
      deptDistribution,
      monthlyAttendance,
    ] = await Promise.all([
      Employee.countDocuments({ status: 'active' }),
      Department.countDocuments(),
      Attendance.countDocuments({ date: { $gte: today, $lt: tomorrow }, status: 'present' }),
      Leave.countDocuments({ status: 'pending' }),
      Employee.find({ status: 'active' })
        .populate('department', 'name')
        .sort({ createdAt: -1 })
        .limit(5),
      Employee.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'dept' } },
        { $unwind: '$dept' },
        { $project: { name: '$dept.name', count: 1 } },
      ]),
      Attendance.aggregate([
        {
          $match: {
            date: {
              $gte: new Date(today.getFullYear(), today.getMonth(), 1),
              $lte: today,
            },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
    ]);

    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const payrollTotal = await Payroll.aggregate([
      { $match: { month: currentMonth, year: currentYear, status: { $in: ['generated', 'paid'] } } },
      { $group: { _id: null, total: { $sum: '$netPay' } } },
    ]);

    res.json({
      success: true,
      stats: {
        totalEmployees,
        totalDepartments,
        presentToday,
        pendingLeaves,
        monthlyPayroll: payrollTotal[0]?.total || 0,
        attendanceRate: totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0,
      },
      recentEmployees,
      deptDistribution,
      monthlyAttendance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDashboardStats };
