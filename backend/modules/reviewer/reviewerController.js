function getReviewerDashboard(req, res) {
  return res.status(200).json({
    workspace: 'reviewer',
    title: 'Reviewer Dashboard',
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
    sections: ['Assigned Queue', 'OCR & Hash Inspection', 'Correction Requests', 'Review History'],
  });
}

module.exports = { getReviewerDashboard };
