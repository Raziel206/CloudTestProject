import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

const env = {
  ...loadEnv(path.join(rootDir, '.env')),
  ...loadEnv(path.join(rootDir, '.env.local')),
};

const projectId = (process.env.VITE_FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || '').trim();
const rawOrganizers = (process.env.VITE_ORGANIZER_EMAILS || env.VITE_ORGANIZER_EMAILS || '').trim();

const organizers = [
  ...new Set(
    rawOrganizers
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  ),
];

const template = fs.readFileSync(path.join(rootDir, 'firestore.rules.template'), 'utf8');
const rulesList = `[${organizers.map((email) => `'${email.replace(/'/g, "\\'")}'`).join(', ')}]`;
fs.writeFileSync(
  path.join(rootDir, 'firestore.rules'),
  template.replace('__ORGANIZER_EMAILS_ARRAY__', rulesList),
  'utf8'
);

if (projectId) {
  fs.writeFileSync(
    path.join(rootDir, '.firebaserc'),
    `${JSON.stringify({ projects: { default: projectId } }, null, 2)}\n`,
    'utf8'
  );
}

console.log(
  `Synced firestore.rules (${organizers.length} organizer${organizers.length === 1 ? '' : 's'})` +
    (projectId ? ` and .firebaserc (${projectId})` : '')
);
