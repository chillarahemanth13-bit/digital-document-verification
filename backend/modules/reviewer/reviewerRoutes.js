const express = require('express');
const { getReviewerDashboard } = require('./reviewerController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('reviewer', 'admin'));
router.get('/', getReviewerDashboard);

module.exports = router;
