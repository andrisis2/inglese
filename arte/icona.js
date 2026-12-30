// Le PNG dell'icona da arte/icona.svg. Uso: node arte/icona.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const svg = fs.readFileSync(path.join(__dirname, 'icona.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  // tonda: angoli stondati e trasparenti; larga: inquadratura più ampia, per la maschera di Android
  async function scatta(misura, file, { tonda = false, larga = false } = {}) {
    await p.setViewportSize({ width: misura, height: misura });
    await p.setContent(`<style>body{margin:0;width:${misura}px;height:${misura}px;overflow:hidden;}
      svg{display:block;width:${misura}px;height:${misura}px;${tonda ? 'border-radius:22%;' : ''}}</style>${larga ? svg.replace('viewBox="0 0 512 512"', 'viewBox="-50 -50 612 612"') : svg}`);
    await p.screenshot({ path: path.join(__dirname, '..', 'icons', file), omitBackground: true });
  }
  await scatta(192, 'bigben-192.png', { tonda: true });
  await scatta(512, 'bigben-512.png', { tonda: true });
  await scatta(512, 'bigben-maskable-512.png', { larga: true });
  await scatta(180, 'bigben-apple-180.png');
  await b.close();
})();
