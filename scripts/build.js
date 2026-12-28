// Junta tudo em dist/petdigital.html, que abre sozinho em qualquer navegador.
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f));
const dados = (f, tipo) => `data:${tipo};base64,${ler(f).toString('base64')}`;

const css = ler('css/style.css').toString()
  .replace(/url\(\.\.\/(.+?\.woff2)\)/g, (_, f) => `url(${dados(f, 'font/woff2')})`);
const html = ler('index.html').toString()
  .replace(/<link rel="stylesheet".*?>/, () => `<style>${css}</style>`)
  .replace(/<script src="(.+?)"><\/script>/g, (_, f) => `<script>${ler(f).toString().replace(/'(assets\/sprites\/.+?\.png)'/g, (__, img) => `'${fs.existsSync(path.join(raiz, img)) ? dados(img, 'image/png') : img}'`)}</script>`);

fs.mkdirSync(path.join(raiz, 'dist'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'dist/petdigital.html'), html);
console.log(`dist/petdigital.html: ${Math.round(html.length / 1024)} KB`);
