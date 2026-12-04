import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const directory = dirname(fileURLToPath(import.meta.url));
const cli = join(homedir(), '.copilot', 'skills', 'reqplan', 'scripts', 'reqplan.mjs');
const mode = process.argv[2] ?? 'review';
if (!['review', 'prototype'].includes(mode)) throw new Error('Mode must be review or prototype.');
for (const command of ['check', 'build']) {
  const args = [cli, command, join(directory, 'plan.json')];
  if (command === 'build') args.push('--mode', mode);
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const output = join(directory, mode === 'prototype' ? 'plan.prototype.html' : 'plan.html');
const html = readFileSync(output, 'utf8');
const preview = readFileSync(join(directory, 'reveal-preview.js'), 'utf8');
if (!html.includes('</body>')) throw new Error('Review template has no body closing tag.');
writeFileSync(output, html.replace('</body>', `<script>${preview}</script>\n</body>`));
console.log(`Embedded offline stadium and coin-toss previews in ${output}.`);
