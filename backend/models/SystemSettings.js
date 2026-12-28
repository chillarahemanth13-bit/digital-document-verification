const mongoose = require('mongoose');

const systemSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    requireReviewerBeforeApprover: { type: Boolean, default: true },
    autoRunOcrOnUpload: { type: Boolean, default: true },
    enableDigitalSignature: { type: Boolean, default: true },
    enableQrVerification: { type: Boolean, default: true },
    maxFileSizeMb: { type: Number, default: 10, min: 1, max: 50 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedByName: { type: String, default: 'System' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemSettings', systemSettingsSchema);
