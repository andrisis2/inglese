// Ritaglia la copertina (arte/copertina.jpg) nelle immagini d'avvio e nel ritratto di Oliver (oliver.jpg). Uso: node arte/rendi.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const QUI = __dirname, RADICE = path.join(QUI, '..');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const foto = fs.readFileSync(path.join(QUI, 'copertina.jpg')).toString('base64');
  async function scatta(w, h, file) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>body{margin:0}img{display:block;width:${w}px;height:${h}px;object-fit:cover}</style><img src="data:image/jpeg;base64,${foto}">`);
    await p.evaluate(() => document.images[0].decode());
    await p.screenshot({ path: path.join(RADICE, file), type: 'jpeg', quality: 86 });
  }
  await scatta(800, 1422, 'splash.jpg');
  fs.mkdirSync(path.join(RADICE, 'splash-ios'), { recursive: true });
  for (const [w, h] of [[750, 1334], [828, 1792], [1125, 2436], [1170, 2532], [1179, 2556], [1242, 2688], [1284, 2778], [1290, 2796]])
    await scatta(w, h, `splash-ios/splash-${w}x${h}.jpg`);
  // il ritratto del tutor: un quadrato attorno al viso (coordinate sulla copertina, 756×1344)
  const x = 253, y = 345, lato = 250, misura = 320, k = misura / lato;
  await p.setViewportSize({ width: misura, height: misura });
  await p.setContent(`<style>body{margin:0;overflow:hidden}img{display:block;width:${756 * k}px;margin:${-y * k}px 0 0 ${-x * k}px}</style><img src="data:image/jpeg;base64,${foto}">`);
  await p.evaluate(() => document.images[0].decode());
  await p.screenshot({ path: path.join(RADICE, 'oliver.jpg'), type: 'jpeg', quality: 88 });
  await b.close();
})();
