const express = require('express');
const { getUserDashboard } = require('./userController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('user', 'admin'));
router.get('/', getUserDashboard);

module.exports = router;
