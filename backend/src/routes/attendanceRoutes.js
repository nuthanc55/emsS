const express = require('express');
const router = express.Router();
const { getAttendance, markAttendance, getMonthlyReport, getTodayStats } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/report', authorize('admin', 'hr'), getMonthlyReport);
router.get('/today', authorize('admin', 'hr'), getTodayStats);
router.route('/')
  .get(getAttendance)
  .post(authorize('admin', 'hr'), markAttendance);

module.exports = router;
