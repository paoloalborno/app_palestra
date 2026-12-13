// Piccolo client Chrome DevTools Protocol per verificare l'app a mano o da script (nessuna dipendenza).
// uso: const b = await launch({ width: 412, height: 915 }); await b.goto(url); await b.shot('out.png'); await b.close();
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA && process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

export async function launch({ width = 412, height = 915, port = 9333 } = {}) {
  const exe = CANDIDATES.find(existsSync);
  if (!exe) throw new Error('Chrome non trovato: imposta CHROME_PATH');
  const dir = mkdtempSync(join(tmpdir(), 'palestra-chrome-'));
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + dir,
    '--no-first-run', '--no-default-browser-check', '--window-size=' + width + ',' + height, 'about:blank'], { stdio: 'ignore' });
  let target = null;
  for (let i = 0; i < 50 && !target; i++) {
    await new Promise(r => setTimeout(r, 200));
    try { target = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find(t => t.type === 'page'); } catch { /* non ancora pronto */ }
  }
  if (!target) { proc.kill(); throw new Error('Chrome non risponde'); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = m => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
    else listeners.forEach(l => l(msg));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const logs = [];
  listeners.push(m => {
    if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push('ERRORE: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  });
  const api = {
    send, logs, sleep,
    async goto(url, wait = 800) { await send('Page.navigate', { url }); await sleep(wait); },
    async evaluate(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async click(selector) { return api.evaluate('(() => { const e = document.querySelector(' + JSON.stringify(selector) + '); if (!e) throw new Error("manca " + ' + JSON.stringify(selector) + '); e.click(); return true; })()'); },
    async shot(path, { fullPage = false } = {}) {
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: fullPage });
      writeFileSync(path, Buffer.from(r.data, 'base64'));
    },
    async offline(on) { await send('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); },
    async close() { try { ws.close(); } catch { /* già chiuso */ } proc.kill(); },
  };
  return api;
}
