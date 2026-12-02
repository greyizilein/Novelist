// Renders the PNG app icons from public/icon.svg. Run: node scripts/make-icons.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
const page = await browser.newPage();

async function render(size, file, { maskable = false } = {}) {
  await page.setViewportSize({ width: size, height: size });
  // Maskable icons need the artwork inside the central 80%, on a full-bleed background.
  const inner = maskable ? Math.round(size * 0.62) : size;
  const html = `<body style="margin:0;background:${maskable ? '#1E232A' : 'transparent'};display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('width="512" height="512"', `width="${inner}" height="${inner}"`)}</div></body>`;
  await page.setContent(html);
  writeFileSync(file, await page.screenshot({ omitBackground: !maskable }));
}

await render(192, 'public/icon-192.png');
await render(512, 'public/icon-512.png');
await render(512, 'public/icon-maskable-512.png', { maskable: true });
await browser.close();
console.log('Icons written to public/');
