// Renders icons/icon.svg to PNG icons at exact pixel sizes.
// Run from anywhere: node scripts/make-icons.cjs
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const svgPath = path.join(root, 'icons', 'icon.svg');
const outputs = [
  { size: 180, file: 'icon-180.png' },
  { size: 192, file: 'icon-192.png' },
  { size: 512, file: 'icon-512.png' }
];

(async () => {
  if (!fs.existsSync(svgPath)) {
    throw new Error('Missing ' + svgPath);
  }
  const svg = fs.readFileSync(svgPath, 'utf8');
  const browser = await chromium.launch();
  try {
    for (const out of outputs) {
      const page = await browser.newPage({
        viewport: { width: out.size, height: out.size },
        deviceScaleFactor: 1
      });
      const html = '<!DOCTYPE html><html><head><style>' +
        'html,body{margin:0;padding:0;background:#1B2745;width:' + out.size + 'px;height:' + out.size + 'px;overflow:hidden}' +
        'svg{display:block;width:' + out.size + 'px;height:' + out.size + 'px}' +
        '</style></head><body>' + svg + '</body></html>';
      await page.setContent(html);
      await page.setViewportSize({ width: out.size, height: out.size });
      await page.screenshot({
        path: path.join(root, 'icons', out.file),
        omitBackground: false,
        clip: { x: 0, y: 0, width: out.size, height: out.size }
      });
      await page.close();
      console.log('wrote icons/' + out.file + ' ' + out.size + 'x' + out.size);
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
