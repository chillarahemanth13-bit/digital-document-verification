const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Document } = require('../../models/Document');
const { analyzeDocumentFile } = require('../../services/ocrService');
const { recordAuditLog } = require('../../services/auditService');
const { createNotification, notifyRole } = require('../../services/notificationService');
const { getUploadsRoot } = require('../../config/paths');

function triggerBackgroundOcr(docId, filePath, mimeType) {
  analyzeDocumentFile(filePath, mimeType)
    .then((ocrAnalysis) => Document.findByIdAndUpdate(docId, { ocrAnalysis }))
    .catch(() => {});
}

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
      currentVersion: 1,
      history: [
        {
          action: 'Submitted',
          status: 'Submitted',
          actor: req.user._id,
          actorName: req.user.name,
          actorRole: req.user.role,
          note: 'Initial document submission',
        },
      ],
    });

    triggerBackgroundOcr(doc._id, diskPath, doc.mimeType);
    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'DOCUMENT_UPLOADED',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: `Uploaded "${doc.title}" (${doc.category})`,
    });
    await createNotification({
      recipient: req.user._id,
      title: `Document Submitted: ${doc.documentId}`,
      message: `"${doc.title}" was uploaded and queued for verification.`,
      type: 'info',
      documentId: doc.documentId,
    });
    await notifyRole('reviewer', {
      title: `New Submission: ${doc.documentId}`,
      message: `${req.user.name} submitted "${doc.title}" (${doc.category}) for review.`,
      type: 'info',
      documentId: doc.documentId,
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

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'DOCUMENT_VIEWED',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: `Viewed "${doc.title}"`,
    });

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

    const diskPath = path.join(getUploadsRoot(), doc.filePath.replace(/^\/uploads\//, ''));
    fs.unlink(diskPath, () => {});
    await doc.deleteOne();

    return res.status(200).json({ message: 'Document deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function reuploadDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400);
      return next(new Error('Please select a revised file in PDF, JPG, JPEG, or PNG format.'));
    }

    const diskPath = req.file.path;
    const doc = await Document.findOne({ _id: req.params.id, owner: req.user._id });
    if (!doc) {
      fs.unlink(diskPath, () => {});
      res.status(404);
      return next(new Error('Document not found.'));
    }

    if (doc.status !== 'Correction Required') {
      fs.unlink(diskPath, () => {});
      res.status(400);
      return next(new Error('Re-upload is only allowed when status is Correction Required.'));
    }

    if (req.file.size === 0 || !hasValidMagicBytes(diskPath, req.file.mimetype)) {
      fs.unlink(diskPath, () => {});
      res.status(400);
      return next(
        new Error('The uploaded file appears corrupted or does not match its file format.')
      );
    }

    const newHash = await computeFileHash(diskPath);
    const note = req.body.note ? String(req.body.note).trim() : '';

    // Archive current version before replacing
    doc.versions.push({
      versionNumber: doc.currentVersion || 1,
      originalName: doc.originalName,
      fileName: doc.fileName,
      filePath: doc.filePath,
      mimeType: doc.mimeType,
      fileSize: doc.fileSize,
      fileHash: doc.fileHash,
      uploadedAt: doc.updatedAt || doc.createdAt,
      note,
    });

    doc.originalName = req.file.originalname;
    doc.fileName = req.file.filename;
    doc.filePath = `/uploads/documents/${req.file.filename}`;
    doc.mimeType = req.file.mimetype;
    doc.fileSize = req.file.size;
    doc.fileHash = newHash;
    doc.currentVersion = (doc.currentVersion || 1) + 1;
    doc.status = 'Submitted';

    doc.history.push({
      action: 'Re-uploaded',
      status: 'Submitted',
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: note || `Uploaded revised version v${doc.currentVersion}`,
    });

    if (note) {
      doc.comments.push({
        author: req.user._id,
        authorName: req.user.name,
        authorRole: req.user.role,
        message: note,
        action: 'reupload',
      });
    }

    await doc.save();
    triggerBackgroundOcr(doc._id, diskPath, doc.mimeType);
    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'DOCUMENT_REUPLOADED',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: `Re-uploaded "${doc.title}" (v${doc.currentVersion})`,
    });
    await createNotification({
      recipient: req.user._id,
      title: `Revised Document Uploaded: ${doc.documentId}`,
      message: `"${doc.title}" (v${doc.currentVersion}) has been re-submitted for verification.`,
      type: 'info',
      documentId: doc.documentId,
    });
    return res.status(200).json({ document: doc });
  } catch (err) {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
    return next(err);
  }
}

async function getDocumentHistory(req, res, next) {
  try {
    const documents = await Document.find({ owner: req.user._id })
      .select(
        'documentId title category status currentVersion originalName filePath mimeType fileSize fileHash versions comments history createdAt updatedAt'
      )
      .sort({ updatedAt: -1 });
    return res.status(200).json({ documents });
  } catch (err) {
    return next(err);
  }
}

async function addDocumentComment(req, res, next) {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      res.status(400);
      return next(new Error('Comment message is required.'));
    }

    const doc = await Document.findById(req.params.id);
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const isOwner = doc.owner.toString() === req.user._id.toString();
    const isStaff = ['reviewer', 'approver', 'admin'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      res.status(403);
      return next(new Error('You do not have permission to comment on this document.'));
    }

    doc.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      message: String(message).trim(),
      action: 'comment',
    });

    await doc.save();
    return res.status(201).json({ comments: doc.comments });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  reuploadDocument,
  getDocumentHistory,
  addDocumentComment,
  deleteDocument,
};
