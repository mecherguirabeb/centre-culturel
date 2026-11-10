import 'dotenv/config';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from 'pg';

const DIST_ENTRY = join(process.cwd(), 'dist', 'modules', 'media', 'media.service.js');

if (!existsSync(DIST_ENTRY)) {
  console.error('Compilez d’abord le backend (npm run build) avant de lancer la migration.');
  process.exit(1);
}

// Le service lit MEDIA_DRIVER / S3_* à l’appel : la bascule disque -> MinIO se fait par l’environnement.
const { MediaService } = await import(pathToFileURL(DIST_ENTRY).href);

const dryRun = process.argv.includes('--dry-run');
const media = new MediaService();

/** Remplace les images base64 par des appels vers /media, ailleurs le document de contenu reste identique. */
async function migrateValue(value, stats) {
  if (typeof value === 'string') {
    if (!value.startsWith('data:image')) {
      return value;
    }
    if (dryRun) {
      // Aucune écriture côté média : on ne fait qu’estimer le poids du document après migration.
      stats.moved.push(`${value.length} octets -> (simulation)`);
      return '/media/simulation.jpg';
    }
    const stored = await media.saveBase64(value);
    stats.moved.push(`${value.length} octets -> ${stored.url}`);
    return stored.url;
  }

  if (Array.isArray(value)) {
    const entries = [];
    for (const item of value) {
      entries.push(await migrateValue(item, stats));
    }
    return entries;
  }

  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = await migrateValue(item, stats);
    }
    return result;
  }

  return value;
}

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const { rows } = await client.query('SELECT section, items, updated_at FROM site_content_sections ORDER BY section');

if (!dryRun) {
  const backupDir = join(process.cwd(), 'backups');
  if (!existsSync(backupDir)) {
    mkdirSync(backupDir, { recursive: true });
  }
  writeFileSync(
    join(backupDir, `pre-media-migration-${Date.now()}.json`),
    JSON.stringify(rows, null, 2)
  );
}

let totalMoved = 0;

for (const row of rows) {
  const before = JSON.stringify(row.items ?? []);
  const stats = { moved: [] };
  const after = await migrateValue(row.items ?? [], stats);
  const json = JSON.stringify(after);

  totalMoved += stats.moved.length;

  console.log(
    `${row.section}: ${stats.moved.length} image(s) déplacée(s), ${formatKb(before.length)} -> ${formatKb(json.length)}`
  );
  stats.moved.forEach((line) => console.log(`    ${line}`));

  if (dryRun || !stats.moved.length) {
    continue;
  }

  await client.query(
    'UPDATE site_content_sections SET items = $1, updated_at = NOW() WHERE section = $2',
    [json, row.section]
  );
}

await client.end();

console.log(
  dryRun
    ? `Simulation terminée : ${totalMoved} image(s) à déplacer. Relancez sans --dry-run pour appliquer.`
    : `Migration terminée : ${totalMoved} image(s) déplacée(s) vers le serveur média.`
);

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(0)} Ko`;
}
