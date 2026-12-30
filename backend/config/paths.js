const os = require('os');
const path = require('path');

function getUploadsRoot() {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'docverify-uploads');
  }
  return path.resolve(__dirname, '..', 'uploads');
}

module.exports = { getUploadsRoot };
