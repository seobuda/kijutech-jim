// Genera los iconos PNG de la PWA a partir de public/ente-icon.svg (uso: node scripts/icons.mjs)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const svg = fs.readFileSync('public/ente-icon.svg', 'utf8');
const browser = await chromium.launch();
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}</style>${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
  await page.screenshot({ path: `public/ente-${size}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
