const fs = require('fs');
const path = require('path');
const { User } = require('../../models/User');

function formatProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    address: user.address || '',
    organization: user.organization || '',
    avatarUrl: user.avatarUrl || '',
    authProvider: user.authProvider || 'local',
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function getProfile(req, res) {
  return res.status(200).json({ user: formatProfile(req.user) });
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, address, organization } = req.body;

    if (!name || !name.trim()) {
      res.status(400);
      return next(new Error('Name is required.'));
    }

    const updates = {
      name: name.trim(),
      phone: phone !== undefined ? String(phone).trim() : req.user.phone,
      address: address !== undefined ? String(address).trim() : req.user.address,
      organization:
        organization !== undefined ? String(organization).trim() : req.user.organization,
    };

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({ user: formatProfile(user) });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      res.status(400);
      return next(new Error('Please select an image file (JPG, PNG, or WEBP).'));
    }

    const oldAvatar = req.user.avatarUrl;
    const newAvatarUrl = `/uploads/avatars/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: newAvatarUrl },
      { new: true }
    );

    // Clean up previous local avatar file if it exists inside uploads/avatars
    if (oldAvatar && oldAvatar.startsWith('/uploads/avatars/')) {
      const oldPath = path.resolve(__dirname, '..', '..', oldAvatar.replace(/^\//, ''));
      fs.unlink(oldPath, () => {});
    }

    return res.status(200).json({ user: formatProfile(user) });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      res.status(400);
      return next(new Error('New password must be at least 6 characters long.'));
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    if (user.password) {
      if (!currentPassword) {
        res.status(400);
        return next(new Error('Current password is required.'));
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        res.status(401);
        return next(new Error('Current password is incorrect.'));
      }
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
};
