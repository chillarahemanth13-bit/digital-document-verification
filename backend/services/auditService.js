const AuditLog = require('../models/AuditLog');

async function recordAuditLog({
  actor,
  actorName = 'System',
  actorRole = 'system',
  action,
  targetType = 'document',
  targetId = '',
  documentId = '',
  details = '',
}) {
  try {
    await AuditLog.create({
      actor: actor || undefined,
      actorName,
      actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      documentId,
      details: details.slice(0, 1000),
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

module.exports = { recordAuditLog };
