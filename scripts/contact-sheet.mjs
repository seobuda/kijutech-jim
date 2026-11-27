// Junta varias capturas en una sola imagen (uso: node scripts/contact-sheet.mjs salida.png cols img1 img2 ...)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
const [out, cols, ...files] = process.argv.slice(2);
const cells = files.map((f) => {
  const b64 = fs.readFileSync(f).toString('base64');
  return `<figure><img src="data:image/png;base64,${b64}"><figcaption>${path.basename(f, '.png')}</figcaption></figure>`;
}).join('');
const html = `<style>body{margin:0;background:#fff;font:14px sans-serif}
main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px;width:${Number(cols) * 300}px}
figure{margin:0}img{width:100%;border:1px solid #ccc}figcaption{text-align:center}</style><main>${cells}</main>`;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
await page.locator('main').screenshot({ path: out });
await browser.close();
