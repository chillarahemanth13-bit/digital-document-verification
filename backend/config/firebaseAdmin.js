const jwt = require('jsonwebtoken');

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = null;
let cachedExpiresAt = 0;

async function getGooglePublicCerts() {
  if (cachedCerts && Date.now() < cachedExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch Google public certificates (${res.status}).`);
  }

  const certs = await res.json();
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  cachedCerts = certs;
  cachedExpiresAt = Date.now() + maxAgeMs;
  return certs;
}

function resolveProjectId() {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON).project_id || '';
    } catch {
      return '';
    }
  }
  return '';
}

async function verifyFirebaseIdToken(idToken) {
  const projectId = resolveProjectId();
  if (!projectId) {
    const err = new Error('Firebase Auth is not configured on the server (set FIREBASE_PROJECT_ID).');
    err.statusCode = 503;
    throw err;
  }

  const unverified = jwt.decode(idToken, { complete: true });
  if (!unverified || !unverified.header || !unverified.header.kid) {
    const err = new Error('Invalid Firebase ID token format.');
    err.statusCode = 401;
    throw err;
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[unverified.header.kid];
  if (!cert) {
    const err = new Error('Unknown Firebase token signing key.');
    err.statusCode = 401;
    throw err;
  }

  const decoded = jwt.verify(idToken, cert, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });

  if (!decoded || typeof decoded === 'string' || !decoded.sub) {
    const err = new Error('Invalid Firebase ID token payload.');
    err.statusCode = 401;
    throw err;
  }

  return {
    ...decoded,
    uid: decoded.sub,
  };
}

module.exports = { verifyFirebaseIdToken };
