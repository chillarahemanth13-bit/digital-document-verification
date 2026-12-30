const Notification = require('../models/Notification');
const { User } = require('../models/User');

async function createNotification({
  recipient,
  title,
  message,
  type = 'info',
  documentId = '',
}) {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      documentId,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

async function notifyRole(role, { title, message, type = 'info', documentId = '' }) {
  try {
    const users = await User.find({ role, isActive: true }).select('_id');
    if (!users.length) return;
    await Notification.insertMany(
      users.map((u) => ({
        recipient: u._id,
        title,
        message,
        type,
        documentId,
      }))
    );
  } catch (err) {
    console.error('Role notification error:', err.message);
  }
}

module.exports = { createNotification, notifyRole };
