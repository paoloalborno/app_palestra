// Screenshot con Chrome headless: node tools/shot.mjs <url> <out.png> [larghezza] [altezza]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const [url, out, w = '412', h = '915'] = process.argv.slice(2);
if (!url || !out) { console.error('uso: node tools/shot.mjs <url> <out.png> [larghezza] [altezza]'); process.exit(2); }
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA && process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const chrome = candidates.find(existsSync);
if (!chrome) { console.error('Chrome non trovato: imposta CHROME_PATH'); process.exit(3); }
const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=4000',
  '--window-size=' + w + ',' + h, '--screenshot=' + resolve(out), url], { stdio: 'inherit' });
process.exit(r.status ?? 1);
