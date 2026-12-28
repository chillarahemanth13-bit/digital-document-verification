const { User, USER_ROLES } = require('../../models/User');
const { Document } = require('../../models/Document');
const { Category } = require('../../models/Category');
const AuditLog = require('../../models/AuditLog');
const SystemSettings = require('../../models/SystemSettings');
const { recordAuditLog } = require('../../services/auditService');

async function getAdminDashboard(req, res, next) {
  try {
    const [
      totalUsers,
      usersByRole,
      totalDocuments,
      docsByStatus,
      totalCategories,
      totalAuditLogs,
      recentAuditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Document.countDocuments(),
      Document.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Category.countDocuments(),
      AuditLog.countDocuments(),
      AuditLog.find().sort({ createdAt: -1 }).limit(6),
    ]);

    const roleCounts = { user: 0, reviewer: 0, approver: 0, admin: 0 };
    for (const item of usersByRole) {
      if (item._id in roleCounts) {
        roleCounts[item._id] = item.count;
      }
    }

    const docStatusCounts = {
      Submitted: 0,
      'Under Review': 0,
      'Correction Required': 0,
      Approved: 0,
      Rejected: 0,
    };
    for (const item of docsByStatus) {
      if (item._id in docStatusCounts) {
        docStatusCounts[item._id] = item.count;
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
        totalDocuments,
        docStatusCounts,
        totalCategories,
        totalAuditLogs,
      },
      recentAuditLogs,
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .select('name email role phone organization isActive createdAt')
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
    ).select('name email role phone organization isActive createdAt');

    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'USER_ROLE_UPDATED',
      targetType: 'user',
      targetId: user._id,
      details: `Updated ${user.email} role to ${role}`,
    });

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
    ).select('name email role phone organization isActive createdAt');

    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'user',
      targetId: user._id,
      details: `${isActive ? 'Activated' : 'Deactivated'} account ${user.email}`,
    });

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const { action, q } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { actorName: regex },
        { action: regex },
        { documentId: regex },
        { details: regex },
      ];
    }

    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({ logs });
  } catch (err) {
    return next(err);
  }
}

async function getReports(_req, res, next) {
  try {
    const [byStatus, byCategory, byOcr, totalDocuments, signedDocuments] = await Promise.all([
      Document.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Document.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Document.aggregate([{ $group: { _id: '$ocrAnalysis.status', count: { $sum: 1 } } }]),
      Document.countDocuments(),
      Document.countDocuments({ status: 'Approved', 'digitalSignature.signatureHash': { $ne: '' } }),
    ]);

    return res.status(200).json({
      reports: {
        totalDocuments,
        signedDocuments,
        byStatus: byStatus.map((s) => ({ name: s._id || 'Unknown', count: s.count })),
        byCategory: byCategory.map((c) => ({ name: c._id || 'Other', count: c.count })),
        byOcr: byOcr.map((o) => ({ name: o._id || 'pending', count: o.count })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getSystemSettings(_req, res, next) {
  try {
    let settings = await SystemSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await SystemSettings.create({ key: 'global' });
    }
    return res.status(200).json({ settings });
  } catch (err) {
    return next(err);
  }
}

async function updateSystemSettings(req, res, next) {
  try {
    const allowed = [
      'requireReviewerBeforeApprover',
      'autoRunOcrOnUpload',
      'enableDigitalSignature',
      'enableQrVerification',
      'maxFileSizeMb',
    ];
    const updates = {
      updatedBy: req.user._id,
      updatedByName: req.user.name,
    };
    for (const key of allowed) {
      if (key in req.body) {
        updates[key] = req.body[key];
      }
    }

    const settings = await SystemSettings.findOneAndUpdate(
      { key: 'global' },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'SYSTEM_SETTINGS_UPDATED',
      targetType: 'settings',
      details: 'Updated approval workflow and verification settings',
    });

    return res.status(200).json({ settings });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminDashboard,
  listUsers,
  updateUserRole,
  updateUserStatus,
  getAuditLogs,
  getReports,
  getSystemSettings,
  updateSystemSettings,
};
