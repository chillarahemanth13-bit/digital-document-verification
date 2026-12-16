const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

function getFirebaseAuth() {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getAuth(existingApps[0]);
  }

  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const projectId = process.env.FIREBASE_PROJECT_ID;

  if (serviceAccountRaw) {
    const parsed = JSON.parse(serviceAccountRaw);
    const app = initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || projectId,
    });
    return getAuth(app);
  }

  if (projectId) {
    const app = initializeApp({ projectId });
    return getAuth(app);
  }

  return null;
}

async function verifyFirebaseIdToken(idToken) {
  const auth = getFirebaseAuth();
  if (!auth) {
    const err = new Error('Firebase Admin is not configured on the server (set FIREBASE_PROJECT_ID).');
    err.statusCode = 503;
    throw err;
  }
  return auth.verifyIdToken(idToken);
}

module.exports = { verifyFirebaseIdToken };
