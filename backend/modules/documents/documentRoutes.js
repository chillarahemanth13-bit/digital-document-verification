const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  reuploadDocument,
  getDocumentHistory,
  addDocumentComment,
  deleteDocument,
} = require('./documentController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');
const { getUploadsRoot } = require('../../config/paths');

const documentsDir = path.join(getUploadsRoot(), 'documents');
fs.mkdirSync(documentsDir, { recursive: true });

const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, documentsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `doc_${req.user._id}_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      return cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed.'));
    }
    return cb(null, true);
  },
});

const router = express.Router();

router.use(protect);

router.post('/upload', authorizeRoles('user', 'admin'), upload.single('document'), uploadDocument);
router.get('/my', getMyDocuments);
router.get('/history', getDocumentHistory);
router.get('/:id', getDocumentById);
router.post('/:id/reupload', authorizeRoles('user', 'admin'), upload.single('document'), reuploadDocument);
router.post('/:id/comments', addDocumentComment);
router.delete('/:id', authorizeRoles('user', 'admin'), deleteDocument);

module.exports = router;
