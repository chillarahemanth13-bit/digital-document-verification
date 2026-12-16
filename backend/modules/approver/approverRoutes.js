const express = require('express');
const { getApproverDashboard } = require('./approverController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('approver', 'admin'));
router.get('/', getApproverDashboard);

module.exports = router;
