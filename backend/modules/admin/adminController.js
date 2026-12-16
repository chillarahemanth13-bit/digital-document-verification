const { User, USER_ROLES } = require('../../models/User');

async function getAdminDashboard(req, res, next) {
  try {
    const [totalUsers, usersByRole] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    ]);

    const roleCounts = { user: 0, reviewer: 0, approver: 0, admin: 0 };
    for (const item of usersByRole) {
      if (item._id in roleCounts) {
        roleCounts[item._id] = item.count;
      }
    }

    return res.status(200).json({
      workspace: 'admin',
      title: 'Administrator Dashboard',
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      stats: {
        totalUsers,
        roleCounts,
      },
      sections: ['User & Role Management', 'Document Categories', 'Approval Workflows', 'Audit Logs & Reports'],
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .select('name email role phone isActive createdAt')
      .sort({ createdAt: -1 });
    return res.status(200).json({ users });
  } catch (err) {
    return next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!USER_ROLES.includes(role)) {
      res.status(400);
      return next(new Error(`Role must be one of: ${USER_ROLES.join(', ')}.`));
    }

    if (req.user._id.toString() === id) {
      res.status(400);
      return next(new Error('You cannot change your own role.'));
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true, runValidators: true }
    ).select('name email role phone isActive createdAt');

    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      res.status(400);
      return next(new Error('isActive must be a boolean.'));
    }

    if (req.user._id.toString() === id && !isActive) {
      res.status(400);
      return next(new Error('You cannot deactivate your own account.'));
    }

    const user = await User.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true }
    ).select('name email role phone isActive createdAt');

    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminDashboard,
  listUsers,
  updateUserRole,
  updateUserStatus,
};
