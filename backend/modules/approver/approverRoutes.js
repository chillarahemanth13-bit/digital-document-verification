const express = require('express');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');
const {
  getApproverDashboard,
  getApproverQueue,
  getDocumentForApproval,
  decideApproval,
} = require('./approverController');

const router = express.Router();

router.use(protect, authorizeRoles('approver', 'admin'));

router.get('/', getApproverDashboard);
router.get('/queue', getApproverQueue);
router.get('/documents/:id', getDocumentForApproval);
router.post('/documents/:id/decide', decideApproval);

module.exports = router;
