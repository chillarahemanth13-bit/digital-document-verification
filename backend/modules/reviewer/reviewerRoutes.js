const express = require('express');
const {
  getReviewerDashboard,
  getReviewerQueue,
  getDocumentForInspection,
  runOcrAnalysis,
  performReviewAction,
} = require('./reviewerController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('reviewer', 'admin'));

router.get('/', getReviewerDashboard);
router.get('/queue', getReviewerQueue);
router.get('/documents/:id', getDocumentForInspection);
router.post('/documents/:id/analyze', runOcrAnalysis);
router.post('/documents/:id/action', performReviewAction);

module.exports = router;
