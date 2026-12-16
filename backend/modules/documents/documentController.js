const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Document } = require('../../models/Document');

function hasValidMagicBytes(filePath, mimeType) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    if (bytesRead < 4) return false;

    if (mimeType === 'application/pdf') {
      return header.subarray(0, 4).toString('ascii') === '%PDF';
    }
    if (mimeType === 'image/png') {
      return (
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47
      );
    }
    if (mimeType === 'image/jpeg') {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

function computeFileHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function generateDocumentId() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(10000, 99999);
  return `DOC-${year}-${suffix}`;
}

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400);
      return next(new Error('Please select a file in PDF, JPG, JPEG, or PNG format.'));
    }

    const diskPath = req.file.path;

    if (req.file.size === 0 || !hasValidMagicBytes(diskPath, req.file.mimetype)) {
      fs.unlink(diskPath, () => {});
      res.status(400);
      return next(
        new Error('The uploaded file appears corrupted or does not match its file format.')
      );
    }

    const fileHash = await computeFileHash(diskPath);
    const { title, category, description } = req.body;
    const cleanTitle =
      title && title.trim()
        ? title.trim()
        : path.parse(req.file.originalname).name;

    const doc = await Document.create({
      documentId: generateDocumentId(),
      owner: req.user._id,
      title: cleanTitle,
      category: category && category.trim() ? category.trim() : 'Other',
      description: description ? String(description).trim() : '',
      originalName: req.file.originalname,
      fileName: req.file.filename,
      filePath: `/uploads/documents/${req.file.filename}`,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      fileHash,
      status: 'Submitted',
    });

    return res.status(201).json({ document: doc });
  } catch (err) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
    return next(err);
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getMyDocuments(req, res, next) {
  try {
    const filter = { owner: req.user._id };
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.q && req.query.q.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      filter.$or = [{ title: regex }, { documentId: regex }, { originalName: regex }];
    }

    const [documents, countsAgg] = await Promise.all([
      Document.find(filter).sort({ createdAt: -1 }),
      Document.aggregate([
        { $match: { owner: req.user._id } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const categoryCounts = {};
    for (const item of countsAgg) {
      categoryCounts[item._id] = item.count;
    }

    return res.status(200).json({ documents, categoryCounts });
  } catch (err) {
    return next(err);
  }
}

async function getDocumentById(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).populate('owner', 'name email');
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const isOwner = doc.owner._id.toString() === req.user._id.toString();
    const isStaff = ['reviewer', 'approver', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      res.status(403);
      return next(new Error('You do not have permission to view this document.'));
    }

    return res.status(200).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

async function deleteDocument(req, res, next) {
  try {
    const doc = await Document.findOne({ _id: req.params.id, owner: req.user._id });
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    if (doc.status !== 'Submitted') {
      res.status(400);
      return next(new Error('Only documents in Submitted status can be deleted.'));
    }

    const diskPath = path.resolve(__dirname, '..', '..', doc.filePath.replace(/^\//, ''));
    fs.unlink(diskPath, () => {});
    await doc.deleteOne();

    return res.status(200).json({ message: 'Document deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  deleteDocument,
};
