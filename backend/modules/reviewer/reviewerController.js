const path = require('path');
const fs = require('fs');
const { Document } = require('../../models/Document');
const { User } = require('../../models/User');
const { analyzeDocumentFile } = require('../../services/ocrService');
const { recordAuditLog } = require('../../services/auditService');
const { createNotification, notifyRole } = require('../../services/notificationService');
const { getUploadsRoot } = require('../../config/paths');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getReviewerDashboard(req, res, next) {
  try {
    const [statusAgg, verifiedCount, recentQueue] = await Promise.all([
      Document.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Document.countDocuments({ 'verification.verifiedBy': req.user._id }),
      Document.find({ status: { $in: ['Submitted', 'Under Review'] } })
        .populate('owner', 'name email organization')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const counts = {
      Submitted: 0,
      'Under Review': 0,
      'Correction Required': 0,
      Approved: 0,
      Rejected: 0,
    };
    let total = 0;
    for (const item of statusAgg) {
      if (item._id in counts) counts[item._id] = item.count;
      total += item.count;
    }

    return res.status(200).json({
      workspace: 'reviewer',
      title: 'Reviewer Dashboard',
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      stats: {
        total,
        submitted: counts.Submitted,
        underReview: counts['Under Review'],
        correctionRequired: counts['Correction Required'],
        approved: counts.Approved,
        rejected: counts.Rejected,
        verifiedByMe: verifiedCount,
      },
      recentQueue,
    });
  } catch (err) {
    return next(err);
  }
}

async function getReviewerQueue(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)) {
      const start = new Date(`${req.query.date}T00:00:00.000Z`);
      const end = new Date(`${req.query.date}T23:59:59.999Z`);
      filter.createdAt = { $gte: start, $lte: end };
    }
    if (req.query.q && req.query.q.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      }).select('_id');
      const ownerIds = matchingUsers.map((u) => u._id);
      filter.$or = [
        { title: regex },
        { documentId: regex },
        { originalName: regex },
        ...(ownerIds.length ? [{ owner: { $in: ownerIds } }] : []),
      ];
    }

    const documents = await Document.find(filter)
      .populate('owner', 'name email organization')
      .sort({ createdAt: -1 });

    return res.status(200).json({ documents });
  } catch (err) {
    return next(err);
  }
}

async function getDocumentForInspection(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).populate(
      'owner',
      'name email phone organization'
    );
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const dupOr = [{ fileHash: doc.fileHash }];
    const certNum = doc.ocrAnalysis?.extractedFields?.certificateNumber;
    if (certNum && certNum.trim()) {
      dupOr.push({ 'ocrAnalysis.extractedFields.certificateNumber': certNum.trim() });
    }

    const duplicateMatches = await Document.find({
      _id: { $ne: doc._id },
      $or: dupOr,
    })
      .select('documentId title status owner createdAt')
      .populate('owner', 'name email');

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'DOCUMENT_VIEWED',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: `Reviewer inspected "${doc.title}"`,
    });

    return res.status(200).json({ document: doc, duplicateMatches });
  } catch (err) {
    return next(err);
  }
}

async function runOcrAnalysis(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).populate(
      'owner',
      'name email phone organization'
    );
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const diskPath = path.join(getUploadsRoot(), doc.filePath.replace(/^\/uploads\//, ''));
    if (!fs.existsSync(diskPath)) {
      res.status(404);
      return next(new Error('Document file is missing from server storage.'));
    }

    const ocrAnalysis = await analyzeDocumentFile(diskPath, doc.mimeType);
    doc.ocrAnalysis = ocrAnalysis;
    await doc.save();

    return res.status(200).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

async function performReviewAction(req, res, next) {
  try {
    const { action, comment } = req.body;
    const validActions = ['start_review', 'verify', 'request_correction', 'reject'];
    if (!validActions.includes(action)) {
      res.status(400);
      return next(new Error(`Invalid review action. Must be one of: ${validActions.join(', ')}.`));
    }

    const doc = await Document.findById(req.params.id).populate(
      'owner',
      'name email phone organization'
    );
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const cleanComment = comment ? String(comment).trim() : '';

    if ((action === 'request_correction' || action === 'reject') && !cleanComment) {
      res.status(400);
      return next(new Error('A comment explaining the reason is required for this action.'));
    }

    if (action === 'start_review') {
      doc.status = 'Under Review';
      doc.history.push({
        action: 'Review Started',
        status: 'Under Review',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment || 'Reviewer began document inspection',
      });
    } else if (action === 'verify') {
      doc.status = 'Under Review';
      doc.verification = {
        verifiedBy: req.user._id,
        verifiedByName: req.user.name,
        verifiedAt: new Date(),
        notes: cleanComment || 'Information verified by reviewer',
      };
      doc.history.push({
        action: 'Verified by Reviewer',
        status: 'Under Review',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment || 'Submitted information verified; ready for Approver',
      });
    } else if (action === 'request_correction') {
      doc.status = 'Correction Required';
      doc.history.push({
        action: 'Correction Requested',
        status: 'Correction Required',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment,
      });
    } else if (action === 'reject') {
      doc.status = 'Rejected';
      doc.history.push({
        action: 'Rejected',
        status: 'Rejected',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment,
      });
    }

    if (cleanComment) {
      doc.comments.push({
        author: req.user._id,
        authorName: req.user.name,
        authorRole: req.user.role,
        message: cleanComment,
        action,
      });
    }

    await doc.save();

    const auditActionMap = {
      start_review: 'REVIEW_STARTED',
      verify: 'DOCUMENT_VERIFIED_BY_REVIEWER',
      request_correction: 'CORRECTION_REQUESTED',
      reject: 'DOCUMENT_REJECTED_BY_REVIEWER',
    };
    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: auditActionMap[action] || 'REVIEW_ACTION',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: cleanComment || `Reviewer performed ${action}`,
    });

    if (action === 'verify' || action === 'request_correction' || action === 'reject') {
      const notifMap = {
        verify: {
          title: `Document Verified: ${doc.documentId}`,
          message: `"${doc.title}" passed reviewer verification and is now awaiting final Approver sign-off.`,
          type: 'info',
        },
        request_correction: {
          title: `Correction Required: ${doc.documentId}`,
          message: `Reviewer requested corrections on "${doc.title}": ${cleanComment}`,
          type: 'warning',
        },
        reject: {
          title: `Document Rejected: ${doc.documentId}`,
          message: `"${doc.title}" was rejected by reviewer: ${cleanComment}`,
          type: 'error',
        },
      };
      const cfg = notifMap[action];
      await createNotification({
        recipient: doc.owner?._id || doc.owner,
        title: cfg.title,
        message: cfg.message,
        type: cfg.type,
        documentId: doc.documentId,
      });

      if (action === 'verify') {
        await notifyRole('approver', {
          title: `Pending Approval: ${doc.documentId}`,
          message: `"${doc.title}" was verified by ${req.user.name} and is ready for final sign-off.`,
          type: 'info',
          documentId: doc.documentId,
        });
      }
    }

    return res.status(200).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReviewerDashboard,
  getReviewerQueue,
  getDocumentForInspection,
  runOcrAnalysis,
  performReviewAction,
};
