function getUserDashboard(req, res) {
  return res.status(200).json({
    workspace: 'user',
    title: 'Applicant Dashboard',
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
    sections: ['Submit Document', 'My Submissions', 'Correction Requests', 'Document History'],
  });
}

module.exports = { getUserDashboard };
