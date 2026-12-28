const mongoose = require('mongoose');

const DOCUMENT_STATUSES = [
  'Submitted',
  'Under Review',
  'Correction Required',
  'Approved',
  'Rejected',
];

const versionSchema = new mongoose.Schema(
  {
    versionNumber: { type: Number, required: true },
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    fileHash: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    authorRole: { type: String, required: true },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    action: { type: String, default: 'comment' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const historySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    status: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: 'System' },
    actorRole: { type: String, default: 'system' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    documentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: 'Other',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    originalName: {
      type: String,
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
      enum: ['application/pdf', 'image/jpeg', 'image/png'],
    },
    fileSize: {
      type: Number,
      required: true,
    },
    fileHash: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: DOCUMENT_STATUSES,
      default: 'Submitted',
    },
    currentVersion: {
      type: Number,
      default: 1,
    },
    versions: {
      type: [versionSchema],
      default: [],
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    history: {
      type: [historySchema],
      default: [],
    },
    ocrAnalysis: {
      status: {
        type: String,
        enum: ['pending', 'completed', 'failed'],
        default: 'pending',
      },
      rawText: { type: String, default: '' },
      confidence: { type: Number, default: null },
      extractedFields: {
        holderName: { type: String, default: '' },
        dates: { type: [String], default: [] },
        certificateNumber: { type: String, default: '' },
        issuer: { type: String, default: '' },
        otherIdentifiers: { type: [String], default: [] },
      },
      analyzedAt: { type: Date },
      error: { type: String, default: '' },
    },
    verification: {
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      verifiedByName: { type: String, default: '' },
      verifiedAt: { type: Date },
      notes: { type: String, default: '' },
    },
    digitalSignature: {
      signedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      signedByName: { type: String, default: '' },
      signedAt: { type: Date },
      signatureHash: { type: String, default: '' },
      algorithm: { type: String, default: 'HMAC-SHA256' },
      qrToken: { type: String, default: '', index: true },
      qrDataUrl: { type: String, default: '' },
      verificationUrl: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

const Document = mongoose.model('Document', documentSchema);

module.exports = { Document, DOCUMENT_STATUSES };
