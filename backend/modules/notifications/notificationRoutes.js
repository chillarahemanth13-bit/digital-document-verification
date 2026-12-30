const express = require('express');
const Notification = require('../../models/Notification');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id, isRead: false }).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);
    return res.status(200).json({ notifications, unreadCount });
  } catch (err) {
    return next(err);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) {
      res.status(404);
      return next(new Error('Notification not found.'));
    }
    return res.status(200).json({ notification });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
