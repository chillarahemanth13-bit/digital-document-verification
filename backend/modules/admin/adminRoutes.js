const express = require('express');
const {
  getAdminDashboard,
  listUsers,
  updateUserRole,
  updateUserStatus,
} = require('./adminController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', getAdminDashboard);
router.get('/users', listUsers);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);

module.exports = router;
