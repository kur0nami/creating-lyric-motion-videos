import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const opts = {
    project: process.cwd(),
    html: 'index.html',
    audio: 'assets/audio.mp3',
    out: 'output.mp4',
    fps: 30,
    duration: null,
    keyframes: false,
    times: null,
    width: 1080,
    height: 1920
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--keyframes') opts.keyframes = true;
    else if (a === '--project') opts.project = path.resolve(argv[++i]);
    else if (a === '--html') opts.html = argv[++i];
    else if (a === '--audio') opts.audio = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--fps') opts.fps = Number(argv[++i]);
    else if (a === '--duration') opts.duration = Number(argv[++i]);
    else if (a === '--times') opts.times = argv[++i].split(',').map(Number).filter(n => !Number.isNaN(n));
    else if (a === '--width') opts.width = Number(argv[++i]);
    else if (a === '--height') opts.height = Number(argv[++i]);
  }
  return opts;
}

const OPTS = parseArgs(process.argv.slice(2));
const ROOT = OPTS.project;
const ENV_PATH = path.join(ROOT, 'assets', 'audio_env.json');
let totalFrames = OPTS.duration ? Math.round(OPTS.duration * OPTS.fps) : 900;
if (!OPTS.duration && fs.existsSync(ENV_PATH)) {
  try {
    const env = JSON.parse(fs.readFileSync(ENV_PATH, 'utf8'));
    if (env.frames) totalFrames = env.frames;
  } catch {}
}

const FRAMES_DIR = path.join(ROOT, 'frames');
if (!OPTS.keyframes) {
  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? OPTS.html : urlPath.replace(/^\/+/, '');
  const full = path.join(ROOT, rel);
  if (!full.startsWith(ROOT) || !fs.existsSync(full)) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/${OPTS.html}`;

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean);
const chromePath = chromeCandidates.find(p => fs.existsSync(p));
if (!chromePath) throw new Error('Chrome executable not found');

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lmg-render-'));
const cdpPort = 9600 + Math.floor(Math.random() * 350);

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--remote-debugging-port=${cdpPort}`,
  `--user-data-dir=${userDataDir}`,
  `--window-size=${OPTS.width},${OPTS.height}`,
  '--hide-scrollbars',
  'about:blank'
], { stdio: 'ignore' });

async function waitForPageTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${cdpPort}/json`);
      const list = await res.json();
      const page = list.find(t => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome CDP target');
}

const wsUrl = await waitForPageTarget();
const ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let msgId = 0;
const pending = new Map();
let onLoadResolve = null;
ws.addEventListener('message', ev => {
  const data = JSON.parse(ev.data);
  if (data.method === 'Page.loadEventFired' && onLoadResolve) {
    onLoadResolve();
    onLoadResolve = null;
  }
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id);
    pending.delete(data.id);
    if (data.error) reject(new Error(data.error.message));
    else resolve(data.result);
  }
});

function cdp(method, params = {}) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', {
  width: OPTS.width,
  height: OPTS.height,
  deviceScaleFactor: 1,
  mobile: false,
});

const loadPromise = new Promise(r => { onLoadResolve = r; });
await cdp('Page.navigate', { url: baseUrl });
await loadPromise;

await cdp('Runtime.evaluate', {
  expression: `new Promise(resolve => {
    const check = () => {
      const imgs = Array.from(document.images).filter(im => im.offsetParent !== null);
      const imgsReady = imgs.every(im => im.complete && im.naturalWidth > 0);
      if (document.readyState === 'complete' && typeof window.setTime === 'function' && imgsReady) {
        resolve(true);
      } else {
        setTimeout(check, 50);
      }
    };
    check();
  })`,
  awaitPromise: true
});

async function renderAtTime(t) {
  await cdp('Runtime.evaluate', {
    expression: `new Promise(r => {
      window.setTime(${Number(t).toFixed(4)});
      const waitImgs = () => {
        const vis = Array.from(document.images).filter(im => im.offsetParent !== null);
        if (vis.every(im => im.complete && im.naturalWidth > 0)) {
          requestAnimationFrame(() => requestAnimationFrame(r));
        } else {
          setTimeout(waitImgs, 15);
        }
      };
      waitImgs();
    })`,
    awaitPromise: true
  });
}

if (OPTS.keyframes) {
  const dur = totalFrames / OPTS.fps;
  const times = OPTS.times?.length ? OPTS.times : [0.12, 0.35, 0.58, 0.82].map(p => Number((dur * p).toFixed(2)));
  const kfDir = path.join(ROOT, 'keyframes');
  fs.rmSync(kfDir, { recursive: true, force: true });
  fs.mkdirSync(kfDir, { recursive: true });
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    await renderAtTime(t);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(kfDir, `kf_${String(i + 1).padStart(2, '0')}_t${t}.png`), Buffer.from(data, 'base64'));
  }
  console.log('Rendered', times.length, 'keyframes to', kfDir);
} else {
  const t0 = Date.now();
  const logStep = Math.max(1, Math.floor(totalFrames / 5));
  for (let f = 0; f < totalFrames; f++) {
    await renderAtTime(f / OPTS.fps);
    const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
    fs.writeFileSync(path.join(FRAMES_DIR, `frame_${String(f).padStart(4, '0')}.jpg`), Buffer.from(data, 'base64'));
    if ((f + 1) % logStep === 0 || f === totalFrames - 1) {
      console.log(`Rendered ${f + 1}/${totalFrames} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
}

ws.close();
chrome.kill('SIGKILL');
server.close();
try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}

if (!OPTS.keyframes) {
  const ff = execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim();
  const outMp4 = path.isAbsolute(OPTS.out) ? OPTS.out : path.join(ROOT, OPTS.out);
  const audioPath = path.isAbsolute(OPTS.audio) ? OPTS.audio : path.join(ROOT, OPTS.audio);
  execFileSync(ff, [
    '-y',
    '-framerate', String(OPTS.fps),
    '-i', path.join(FRAMES_DIR, 'frame_%04d.jpg'),
    '-i', audioPath,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    '-movflags', '+faststart',
    outMp4
  ], { stdio: 'inherit' });
  console.log('Muxed video:', outMp4);
}
