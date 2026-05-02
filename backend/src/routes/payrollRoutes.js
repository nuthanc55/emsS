const express = require('express');
const router = express.Router();
const { getPayrolls, generatePayroll, getPayslip, getPayrollOverview } = require('../controllers/payrollController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/overview', authorize('admin', 'hr'), getPayrollOverview);
router.route('/')
  .get(getPayrolls)
  .post(authorize('admin', 'hr'), generatePayroll);
router.get('/:id', getPayslip);

module.exports = router;
