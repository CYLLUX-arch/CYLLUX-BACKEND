const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

function loadEnv() {
  const rootDir = path.join(__dirname, '..', '..');
  const envPath = process.env.NODE_ENV === 'test'
    ? path.join(rootDir, '.env.test')
    : path.join(rootDir, '.env');

  if (fs.existsSync(envPath)) {
    dotenv.config({
      path: envPath,
      override: true,
    });
  }
}

module.exports = loadEnv;
