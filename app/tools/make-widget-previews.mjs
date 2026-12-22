// Draws the pictures Android shows in its widget picker, using made-up games instead of real art.
// Drawn at double size with zoom, because the browser refuses very narrow windows.
// Run from app/: node tools/make-widget-previews.mjs   (needs Microsoft Edge or Chrome; set BROWSER to its path)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'widget-previews-'));
const font = (name, file) =>
  `@font-face{font-family:${name};src:url('${pathToFileURL(path.resolve('node_modules/@expo-google-fonts', file))}')}`;
const art = (a, b) => `background:radial-gradient(circle at 85% 0,${a},transparent 62%),radial-gradient(circle at 0 100%,${b},transparent 60%),#10131C`;

const css = `${font('Sora', 'sora/600SemiBold/Sora_600SemiBold.ttf')}${font('Inter', 'inter/600SemiBold/Inter_600SemiBold.ttf')}
*{margin:0;box-sizing:border-box} body{zoom:2;background:transparent;font-family:Inter;color:#F4F5F7}
.w{position:absolute;inset:0;background:#0A0B0E;border-radius:22px;overflow:hidden}
.c{position:relative;border-radius:12px;overflow:hidden}
.c:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 20%,rgba(10,11,14,.85))}
.t{position:absolute;left:8px;bottom:8px;z-index:1;font-size:12px;line-height:1.3}
.a{color:#FFC66B;font-size:11px}.r{color:#FF8A7A}`;

const cell = (a, b, title, time, urgent) =>
  `<div class=c style="${art(a, b)}"><div class=t>${title}<div class="a ${urgent ? 'r' : ''}">${time}</div></div></div>`;

const pages = {
  'ending-soon': [300, 226, `<div class=w style="${art('#5B7CFA', '#1FD1A5')}"><div class=c style="position:absolute;inset:0;border-radius:22px"></div>
    <span style="position:absolute;left:14px;top:14px;background:rgba(10,11,14,.82);color:#C8F560;font-size:11px;padding:4px 9px;border-radius:11px">Free on Steam</span>
    <div style="position:absolute;left:14px;bottom:14px"><div style="font:17px Sora">Your next free game</div><div class=r style="font-size:13px;margin-top:4px">7 hours left</div></div></div>`],
  'free-now': [406, 226, `<div class=w style="padding:12px;display:flex;flex-direction:column">
    <div style="font:14px Sora;height:26px;padding:0 2px;display:flex;justify-content:space-between">Free right now<span style="font:12px Inter;color:#C8F560">+2 more</span></div>
    <div style="flex:1;display:grid;grid-template:1fr 1fr/1fr 1fr;gap:8px">${cell('#A89BFF', '#38307A', 'Free on Epic', '7 hours left', true)}${cell('#5B7CFA', '#1FD1A5', 'Free on Steam', '3 days left')}${cell('#C77DFF', '#5A2A82', 'Free on GOG', '5 days left')}${cell('#1FD1A5', '#5B7CFA', 'Free on Steam', '6 days left')}</div></div>`],
};

fs.mkdirSync('assets/widgets', { recursive: true });
await Promise.all(
  Object.entries(pages).map(async ([name, [w, h, body]]) => {
    const page = path.join(tmp, `${name}.html`);
    const out = path.resolve('assets/widgets', `${name}.png`);
    fs.writeFileSync(page, `<!doctype html><meta charset=utf-8><style>${css}</style>${body}`);
    fs.rmSync(out, { force: true });
    const child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(tmp, name)}`, '--default-background-color=00000000',
      `--window-size=${w * 2},${h * 2}`, `--screenshot=${out}`, pathToFileURL(page).href], { stdio: 'ignore' });
    await new Promise((done) => child.on('exit', done));
    for (let i = 0; i < 60 && !fs.existsSync(out); i++) await new Promise((r) => setTimeout(r, 250));
    console.log(fs.existsSync(out) ? `Made ${out}` : `Failed: ${name}`);
  })
);
await new Promise((r) => setTimeout(r, 500));
try {
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
} catch {
  console.log(`Couldn't remove ${tmp}; it's safe to delete.`);
}
