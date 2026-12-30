// Le PNG dell'icona da arte/icona.svg. Uso: node arte/icona.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const svg = fs.readFileSync(path.join(__dirname, 'icona.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  // tonda: angoli stondati e trasparenti; margine: spazio per la maschera di Android
  async function scatta(misura, file, { tonda = false, margine = 0 } = {}) {
    await p.setViewportSize({ width: misura, height: misura });
    await p.setContent(`<style>body{margin:0;width:${misura}px;height:${misura}px;overflow:hidden;}
      svg{display:block;width:${misura}px;height:${misura}px;${tonda ? 'border-radius:22%;' : ''}}
      #soggetto{transform:scale(${1 - 2 * margine});transform-origin:256px 256px}</style>${svg}`);
    await p.screenshot({ path: path.join(__dirname, '..', 'icons', file), omitBackground: true });
  }
  await scatta(192, 'biscuit-192.png', { tonda: true });
  await scatta(512, 'biscuit-512.png', { tonda: true });
  await scatta(512, 'biscuit-maskable-512.png', { margine: .12 });
  await scatta(180, 'biscuit-apple-180.png');
  await b.close();
})();
