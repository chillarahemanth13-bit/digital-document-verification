const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword,
} = require('./profileController');
const { protect } = require('../../middleware/authMiddleware');
const { getUploadsRoot } = require('../../config/paths');

const avatarsDir = path.join(getUploadsRoot(), 'avatars');
fs.mkdirSync(avatarsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `avatar_${req.user._id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WEBP images are allowed.'));
    }
    return cb(null, true);
  },
});

const router = express.Router();

router.use(protect);

router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.put('/password', changePassword);

module.exports = router;
