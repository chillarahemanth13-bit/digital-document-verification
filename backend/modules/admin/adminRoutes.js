const express = require('express');
const {
  getAdminDashboard,
  listUsers,
  updateUserRole,
  updateUserStatus,
  getAuditLogs,
  getReports,
  getSystemSettings,
  updateSystemSettings,
} = require('./adminController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', getAdminDashboard);
router.get('/users', listUsers);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);
router.get('/audit-logs', getAuditLogs);
router.get('/reports', getReports);
router.get('/settings', getSystemSettings);
router.patch('/settings', updateSystemSettings);

module.exports = router;
