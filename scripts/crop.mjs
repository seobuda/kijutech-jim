// Recorta una zona de una imagen (uso: node scripts/crop.mjs entrada.png salida.png x y w h)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [inp, out, x, y, w, h] = process.argv.slice(2);
const b64 = fs.readFileSync(inp).toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
await page.setContent(`<style>body{margin:0;overflow:hidden}</style><img style="position:absolute;left:-${x}px;top:-${y}px" src="data:image/png;base64,${b64}">`);
await page.screenshot({ path: out });
await browser.close();
