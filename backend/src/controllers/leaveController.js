const Leave = require('../models/Leave');
const Employee = require('../models/Employee');

// @desc    Get leave requests
// @route   GET /api/leave
// @access  Private
const getLeaves = async (req, res) => {
  try {
    const { status, employeeId, page = 1, limit = 10 } = req.query;
    const query = {};

    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ user: req.user._id });
      if (emp) query.employee = emp._id;
    } else if (employeeId) {
      query.employee = employeeId;
    }

    if (status) query.status = status;

    const total = await Leave.countDocuments(query);
    const leaves = await Leave.find(query)
      .populate('employee', 'name employeeId department avatar')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, total, leaves });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Apply for leave
// @route   POST /api/leave
// @access  Private
const applyLeave = async (req, res) => {
  try {
    const { type, startDate, endDate, reason } = req.body;

    // Determine which employee is applying
    let employeeId;
    if (req.user.role === 'employee') {
      const emp = await Employee.findOne({ user: req.user._id });
      if (!emp) return res.status(404).json({ success: false, message: 'Employee record not found' });
      employeeId = emp._id;
    } else {
      employeeId = req.body.employee;
    }

    const leave = await Leave.create({
      employee: employeeId,
      type,
      startDate,
      endDate,
      reason,
    });

    res.status(201).json({ success: true, leave });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve or reject leave
// @route   PUT /api/leave/:id/status
// @access  Private (Admin, HR)
const updateLeaveStatus = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected' });
    }

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      {
        status,
        approvedBy: req.user._id,
        approvedAt: new Date(),
        rejectionReason: status === 'rejected' ? rejectionReason : undefined,
      },
      { new: true }
    ).populate('employee', 'name employeeId');

    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    res.json({ success: true, leave });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get leave balance for an employee
// @route   GET /api/leave/balance/:employeeId
// @access  Private
const getLeaveBalance = async (req, res) => {
  try {
    const year = new Date().getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31);

    const leaves = await Leave.find({
      employee: req.params.employeeId,
      status: 'approved',
      startDate: { $gte: startOfYear, $lte: endOfYear },
    });

    // Standard leave entitlements
    const entitlements = { annual: 15, sick: 10, casual: 6, maternity: 90, paternity: 5, unpaid: 0 };
    const used = { annual: 0, sick: 0, casual: 0, maternity: 0, paternity: 0, unpaid: 0 };

    leaves.forEach((l) => {
      if (used[l.type] !== undefined) used[l.type] += l.days || 0;
    });

    const balance = {};
    Object.keys(entitlements).forEach((type) => {
      balance[type] = {
        entitled: entitlements[type],
        used: used[type],
        remaining: Math.max(0, entitlements[type] - used[type]),
      };
    });

    res.json({ success: true, balance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getLeaves, applyLeave, updateLeaveStatus, getLeaveBalance };
