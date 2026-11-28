const sharp = require('d:/Sigic/codigo/plataforma/node_modules/sharp');
const fs = require('fs');

async function processDevice(name, sourceFile, crop, screenBox, borderRadius) {
  // 1. Extract outer body
  const bodyBuf = await sharp('d:/Sigic/codigo/landing/assets/' + sourceFile)
    .extract(crop)
    .toBuffer();

  const w = crop.width;
  const h = crop.height;

  // 2. Punch screen hole using SVG mask
  const svg = `
<svg width="${w}" height="${h}">
  <rect width="${w}" height="${h}" fill="white" />
  <rect x="${screenBox.left}" y="${screenBox.top}" width="${screenBox.width}" height="${screenBox.height}" rx="${borderRadius}" ry="${borderRadius}" fill="black" />
</svg>
`;

  await sharp(bodyBuf)
    .ensureAlpha()
    .composite([{ input: Buffer.from(svg), blend: 'dest-in' }])
    .webp({ quality: 95 })
    .toFile('d:/Sigic/codigo/landing/assets/' + name + '-clean.webp');

  console.log(name, 'Saved clean frame. Dimensions:', w, 'x', h);
  console.log(name, 'Screen Box Percentages:', {
    top: (screenBox.top / h * 100).toFixed(3) + '%',
    left: (screenBox.left / w * 100).toFixed(3) + '%',
    width: (screenBox.width / w * 100).toFixed(3) + '%',
    height: (screenBox.height / h * 100).toFixed(3) + '%',
    bottom: ((h - (screenBox.top + screenBox.height)) / h * 100).toFixed(3) + '%',
    right: ((w - (screenBox.left + screenBox.width)) / w * 100).toFixed(3) + '%',
    aspectRatio: (screenBox.width / screenBox.height).toFixed(4)
  });
}

async function run() {
  // Telefono
  await processDevice('telefono', 'telefono-frame-user.webp', 
    { left: 96, top: 18, width: 490, height: 993 },
    { left: 27, top: 22, width: 436, height: 948 },
    42
  );

  // Tablet
  await processDevice('tablet', 'tablet-frame-user.webp',
    { left: 51, top: 16, width: 925, height: 647 },
    { left: 32, top: 31, width: 861, height: 585 },
    24
  );

  // Notebook
  await processDevice('notebook', 'notebook-frame-user.webp',
    { left: 10, top: 23, width: 1004, height: 642 },
    { left: 74, top: 20, width: 856, height: 470 },
    8
  );
}

run().catch(console.error);
