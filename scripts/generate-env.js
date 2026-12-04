/**
 * Generates src/environments/environment.prod.ts at build time from
 * environment variables (Vercel / GitHub Actions / local .env) so that
 * environment.prod.ts can stay gitignored without breaking builds.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const ENV_FILE_PATH = path.join(ROOT_DIR, '.env');
const PROD_ENV_PATH = path.join(ROOT_DIR, 'src', 'environments', 'environment.prod.ts');

const DEFAULTS = {
  API_URL: 'https://api.melizzo.com',
  WHATSAPP_SERVICE_URL: 'https://wa.me/17059270127',
  APP_ENCRYPTION_KEY: 'melizzo-prod-default-encryption-key-set-in-env',
};

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const parsed = {};
  const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    parsed[key] = value;
  }

  return parsed;
}

function resolveEnvValues() {
  const dotEnv = loadDotEnv(ENV_FILE_PATH);
  const resolved = {};
  let hasExplicitOverride = false;

  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const raw = process.env[key] ?? dotEnv[key];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      resolved[key] = raw.trim();
      hasExplicitOverride = true;
    } else {
      resolved[key] = fallback;
    }
  }

  return { resolved, hasExplicitOverride };
}

function main() {
  const { resolved, hasExplicitOverride } = resolveEnvValues();

  if (fs.existsSync(PROD_ENV_PATH) && !hasExplicitOverride) {
    console.log('Using existing src/environments/environment.prod.ts');
    return;
  }

  const contents = [
    '// Auto-generated at build time by scripts/generate-env.js',
    'export const environment = {',
    '  production: true,',
    `  apiUrl: ${JSON.stringify(resolved.API_URL)},`,
    `  whatsAppServiceUrl: ${JSON.stringify(resolved.WHATSAPP_SERVICE_URL)},`,
    `  encryptionKey: ${JSON.stringify(resolved.APP_ENCRYPTION_KEY)},`,
    '};',
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(PROD_ENV_PATH), { recursive: true });
  fs.writeFileSync(PROD_ENV_PATH, contents, 'utf-8');

  console.log(
    hasExplicitOverride
      ? 'Generated src/environments/environment.prod.ts from environment variables.'
      : 'Generated src/environments/environment.prod.ts with default production config.'
  );
}

main();
