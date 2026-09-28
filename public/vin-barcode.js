/* Photo decoding stays on the device. ZXing-WASM is vendored with its license. */
(function (root) {
  const normalize = text => {
    let value = String(text || '').trim().toUpperCase().replace(/^\*|\*$/g, '');
    // Some vehicle labels encode an I identifier before the 17 VIN characters.
    if (/^I[A-HJ-NPR-Z0-9]{17}$/.test(value)) value = value.slice(1);
    return /^[A-HJ-NPR-Z0-9]{17}$/.test(value) ? value : null;
  };
  async function decode(image, { isCancelled = () => false } = {}) {
    if (!root.ZXingWASM) throw new Error('Barcode reader could not load. Refresh and try again.');
    root.ZXingWASM.prepareZXingModule({ overrides: { locateFile: () => '/vendor/zxing_reader.wasm' } });
    const canvas = document.createElement('canvas');
    try {
      const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
      const scale = Math.min(1, 3200 / Math.max(width, height));
      canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (isCancelled()) return null;
      const results = await root.ZXingWASM.readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), {
        formats: ['Code39', 'Code128', 'Code93'], tryHarder: true, tryRotate: true, tryInvert: true, maxNumberOfSymbols: 8
      });
      if (isCancelled()) return null;
      const vins = [...new Set(results.map(result => normalize(result.text)).filter(Boolean))];
      if (vins.length > 1) throw new Error('More than one VIN found. Photograph one vehicle barcode at a time.');
      return vins[0] || null;
    } finally { canvas.width = canvas.height = 1; }
  }
  root.DiagflowBarcode = { normalize, decode };
  if (typeof module !== 'undefined') module.exports = root.DiagflowBarcode;
})(typeof window !== 'undefined' ? window : globalThis);
