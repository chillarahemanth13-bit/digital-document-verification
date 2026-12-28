const express = require('express');
const { Document } = require('../../models/Document');

const router = express.Router();

// Public QR / Document ID verification endpoint
router.get('/:token', async (req, res, next) => {
  try {
    const raw = String(req.params.token || '').trim();
    if (!raw) {
      res.status(400);
      return next(new Error('Verification token or Document ID is required.'));
    }

    const doc = await Document.findOne({
      $or: [{ 'digitalSignature.qrToken': raw }, { documentId: raw.toUpperCase() }],
    }).populate('owner', 'name organization');

    if (!doc) {
      return res.status(404).json({
        valid: false,
        message: 'No matching verification record found for this token or Document ID.',
      });
    }

    const isApproved = doc.status === 'Approved' && Boolean(doc.digitalSignature?.signatureHash);

    return res.status(200).json({
      valid: isApproved,
      record: {
        documentId: doc.documentId,
        title: doc.title,
        category: doc.category,
        status: doc.status,
        currentVersion: doc.currentVersion,
        ownerName: doc.owner?.name || 'Applicant',
        ownerOrganization: doc.owner?.organization || '',
        fileHash: doc.fileHash,
        verifiedByName: doc.verification?.verifiedByName || '',
        verifiedAt: doc.verification?.verifiedAt || null,
        signedByName: doc.digitalSignature?.signedByName || '',
        signedAt: doc.digitalSignature?.signedAt || null,
        signatureHash: doc.digitalSignature?.signatureHash || '',
        algorithm: doc.digitalSignature?.algorithm || 'HMAC-SHA256',
        qrToken: doc.digitalSignature?.qrToken || '',
        extractedFields: doc.ocrAnalysis?.extractedFields || null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
