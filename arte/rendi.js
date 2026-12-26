// Trasforma il disegno SVG nelle immagini d'avvio. Uso: node arte/rendi.js <font Baloo 2 extrabold (ttf o woff2)>
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const QUI = __dirname, RADICE = path.join(QUI, '..');
const font = process.argv[2] || path.join(RADICE, 'fonts', 'baloo-800.woff2');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const tipo = font.endsWith('woff2') ? 'font/woff2' : 'font/ttf';
  const css = `@font-face{font-family:Baloo;src:url(data:${tipo};base64,${fs.readFileSync(font).toString('base64')})}`;
  async function scatta(w, h, file) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>${css}body{margin:0;background:#79bdee}svg{display:block;width:${w}px;height:${h}px}</style>${fs.readFileSync(path.join(QUI, 'copertina.svg'), 'utf8')}`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(RADICE, file), type: 'jpeg', quality: 86 });
  }
  await scatta(800, 1422, 'splash.jpg');
  fs.mkdirSync(path.join(RADICE, 'splash-ios'), { recursive: true });
  for (const [w, h] of [[750, 1334], [828, 1792], [1125, 2436], [1170, 2532], [1179, 2556], [1242, 2688], [1284, 2778], [1290, 2796]])
    await scatta(w, h, `splash-ios/splash-${w}x${h}.jpg`);
  await b.close();
})();
