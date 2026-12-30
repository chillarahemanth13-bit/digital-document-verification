const crypto = require('crypto');
const QRCode = require('qrcode');
const { Document } = require('../../models/Document');
const { User } = require('../../models/User');
const SystemSettings = require('../../models/SystemSettings');
const { recordAuditLog } = require('../../services/auditService');
const { createNotification } = require('../../services/notificationService');

async function getApproverDashboard(req, res, next) {
  try {
    const [
      total,
      submitted,
      underReview,
      correctionRequired,
      approved,
      rejected,
      approvedByMe,
      qrIssued,
      recentQueue,
    ] = await Promise.all([
      Document.countDocuments(),
      Document.countDocuments({ status: 'Submitted' }),
      Document.countDocuments({ status: 'Under Review' }),
      Document.countDocuments({ status: 'Correction Required' }),
      Document.countDocuments({ status: 'Approved' }),
      Document.countDocuments({ status: 'Rejected' }),
      Document.countDocuments({ 'digitalSignature.signedBy': req.user._id }),
      Document.countDocuments({ status: 'Approved', 'digitalSignature.qrToken': { $ne: '' } }),
      Document.find({ status: { $in: ['Under Review', 'Approved', 'Submitted'] } })
        .populate('owner', 'name email organization')
        .sort({ updatedAt: -1 })
        .limit(6),
    ]);

    return res.status(200).json({
      workspace: 'approver',
      title: 'Approver Dashboard',
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      stats: {
        total,
        submitted,
        underReview,
        correctionRequired,
        approved,
        rejected,
        approvedByMe,
        qrIssued,
      },
      recentQueue,
    });
  } catch (err) {
    return next(err);
  }
}

async function getApproverQueue(req, res, next) {
  try {
    const { status, category, q, date } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      filter.createdAt = { $gte: start, $lte: end };
    }
    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const matchingUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      }).select('_id');
      const ownerIds = matchingUsers.map((u) => u._id);
      filter.$or = [
        { documentId: regex },
        { title: regex },
        { originalName: regex },
        ...(ownerIds.length ? [{ owner: { $in: ownerIds } }] : []),
      ];
    }

    const documents = await Document.find(filter)
      .populate('owner', 'name email phone organization')
      .sort({ updatedAt: -1 });

    return res.status(200).json({ documents });
  } catch (err) {
    return next(err);
  }
}

async function getDocumentForApproval(req, res, next) {
  try {
    const doc = await Document.findById(req.params.id).populate(
      'owner',
      'name email phone organization'
    );
    if (!doc) {
      res.status(404);
      return next(new Error('Document not found.'));
    }

    const duplicateMatches = await Document.find({
      fileHash: doc.fileHash,
      _id: { $ne: doc._id },
    })
      .select('documentId title status owner createdAt')
      .populate('owner', 'name email')
      .limit(5);

    return res.status(200).json({ document: doc, duplicateMatches });
  } catch (err) {
    return next(err);
  }
}

async function decideApproval(req, res, next) {
  try {
    const { action, comment } = req.body;
    const validActions = ['approve', 'request_correction', 'reject'];
    if (!validActions.includes(action)) {
      res.status(400);
      return next(new Error(`Invalid action. Must be one of: ${validActions.join(', ')}.`));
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
      return next(new Error('A comment explaining the reason is required for this decision.'));
    }

    const settings = (await SystemSettings.findOne({ key: 'global' })) || {
      requireReviewerBeforeApprover: true,
      enableDigitalSignature: true,
      enableQrVerification: true,
    };

    if (
      action === 'approve' &&
      settings.requireReviewerBeforeApprover &&
      !doc.verification?.verifiedByName &&
      doc.status === 'Submitted'
    ) {
      res.status(400);
      return next(
        new Error('This workflow requires Reviewer verification before final Approver sign-off.')
      );
    }

    if (action === 'approve') {
      const signedAt = new Date();
      const secret = process.env.JWT_SECRET || 'docverify-signature-key';
      const payload = `${doc.documentId}|${doc.fileHash}|${req.user._id}|${signedAt.toISOString()}`;
      const signatureHash = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      const qrToken = doc.digitalSignature?.qrToken || crypto.randomBytes(12).toString('hex');
      const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
      const verificationUrl = `${clientOrigin.replace(/\/$/, '')}/verify/${qrToken}`;
      const qrDataUrl =
        settings.enableQrVerification !== false
          ? await QRCode.toDataURL(verificationUrl, {
              width: 240,
              margin: 2,
              color: { dark: '#0f172a', light: '#ffffff' },
            })
          : '';

      doc.status = 'Approved';
      doc.digitalSignature = {
        signedBy: req.user._id,
        signedByName: req.user.name,
        signedAt,
        signatureHash: settings.enableDigitalSignature !== false ? signatureHash : '',
        algorithm: 'HMAC-SHA256',
        qrToken,
        qrDataUrl,
        verificationUrl,
        notes: cleanComment || 'Digitally signed and approved for issuance.',
      };
      doc.history.push({
        action: 'Approved & Digitally Signed',
        status: 'Approved',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment || 'Final approval and QR verification issued',
      });
      if (cleanComment) {
        doc.comments.push({
          author: req.user._id,
          authorName: req.user.name,
          authorRole: req.user.role,
          message: cleanComment,
          action: 'approve',
        });
      }

      await doc.save();

      await recordAuditLog({
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'DOCUMENT_APPROVED_SIGNED',
        targetType: 'document',
        targetId: doc._id,
        documentId: doc.documentId,
        details: `Approved and issued QR token ${qrToken}`,
      });

      await createNotification({
        recipient: doc.owner?._id || doc.owner,
        title: `Document Approved: ${doc.documentId}`,
        message: `"${doc.title}" has been digitally signed and approved. Your QR verification code is ready.`,
        type: 'success',
        documentId: doc.documentId,
      });

      return res.status(200).json({ document: doc });
    }

    if (action === 'request_correction') {
      doc.status = 'Correction Required';
      doc.comments.push({
        author: req.user._id,
        authorName: req.user.name,
        authorRole: req.user.role,
        message: cleanComment,
        action: 'request_correction',
      });
      doc.history.push({
        action: 'Correction Requested by Approver',
        status: 'Correction Required',
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        note: cleanComment,
      });
      await doc.save();

      await recordAuditLog({
        actor: req.user._id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'APPROVER_REQUESTED_CORRECTION',
        targetType: 'document',
        targetId: doc._id,
        documentId: doc.documentId,
        details: cleanComment,
      });

      await createNotification({
        recipient: doc.owner?._id || doc.owner,
        title: `Correction Required: ${doc.documentId}`,
        message: `Approver requested corrections on "${doc.title}": ${cleanComment}`,
        type: 'warning',
        documentId: doc.documentId,
      });

      return res.status(200).json({ document: doc });
    }

    // Reject
    doc.status = 'Rejected';
    doc.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      authorRole: req.user.role,
      message: cleanComment,
      action: 'reject',
    });
    doc.history.push({
      action: 'Rejected by Approver',
      status: 'Rejected',
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: cleanComment,
    });
    await doc.save();

    await recordAuditLog({
      actor: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'DOCUMENT_REJECTED_BY_APPROVER',
      targetType: 'document',
      targetId: doc._id,
      documentId: doc.documentId,
      details: cleanComment,
    });

    await createNotification({
      recipient: doc.owner?._id || doc.owner,
      title: `Document Rejected: ${doc.documentId}`,
      message: `"${doc.title}" was rejected: ${cleanComment}`,
      type: 'error',
      documentId: doc.documentId,
    });

    return res.status(200).json({ document: doc });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getApproverDashboard,
  getApproverQueue,
  getDocumentForApproval,
  decideApproval,
};
