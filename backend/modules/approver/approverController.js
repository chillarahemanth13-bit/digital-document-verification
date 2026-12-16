function getApproverDashboard(req, res) {
  return res.status(200).json({
    workspace: 'approver',
    title: 'Approver Dashboard',
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
    sections: ['Ready for Sign-Off', 'Digital Signatures', 'Approved & QR Records', 'Approval Log'],
  });
}

module.exports = { getApproverDashboard };
