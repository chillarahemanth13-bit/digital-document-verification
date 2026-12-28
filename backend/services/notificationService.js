const Notification = require('../models/Notification');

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

module.exports = { createNotification };
