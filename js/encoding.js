/* Works out which encoding old Chinese text uses, and decodes it.
 * Handles UTF-8, UTF-16 with a byte order mark, GBK/GB18030 (Simplified) and Big5 (Traditional).
 * Anything it isn't sure about is reported as null, so callers can leave the bytes alone. */
(() => {
  const SAMPLE = 65536;

  // Very frequent characters. Real Chinese prose is full of them; text read in the wrong encoding is not.
  const COMMON = new Set('的一是不了在人有我他中上大和地到以要就出可也你生能而子那得下自之年作用道行所然家事成方多去法如都同面起看定天分好小部其些主理心她本前但因只想' +
    '这个们来为国说时会对于着过发后里种经么学现当没动还进样开从实' + '這個們來為國說時會對於著過發後裡種經麼學現當沒動還進樣開從實' + '，。：、！？“”「」');

  // The double-byte area that holds each encoding's everyday characters.
  const EVERYDAY = {
    gb18030: (a, b) => (a >= 0xb0 && a <= 0xd7 && b >= 0xa1) || (a === 0xa1 || a === 0xa3) && b >= 0xa1,
    big5: (a, b) => (a >= 0xa4 && a <= 0xc6 || a === 0xa1) && (b >= 0x40 && b <= 0x7e || b >= 0xa1),
  };

  const isUtf8 = bytes => {
    try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); return true; } catch { return false; }
  };

  // Share of double-byte pairs that fall in the everyday area.
  function everydayShare(bytes, encoding) {
    let pairs = 0, hits = 0;
    for (let i = 0; i < bytes.length - 1; i++) {
      if (bytes[i] < 0x80) continue;
      pairs++;
      if (EVERYDAY[encoding](bytes[i], bytes[i + 1])) hits++;
      i++;
    }
    return pairs ? hits / pairs : 0;
  }

  function score(bytes, encoding) {
    const chars = [...new TextDecoder(encoding).decode(bytes)].filter(c => c > '\x7f');
    const total = chars.length || 1;
    return {
      encoding,
      everyday: everydayShare(bytes, encoding),
      common: chars.filter(c => COMMON.has(c)).length / total,
      broken: chars.filter(c => c === '\ufffd').length / total,
    };
  }

  const best = bytes => ['gb18030', 'big5'].map(e => score(bytes, e))
    .sort((a, b) => (b.everyday + b.common - b.broken) - (a.everyday + a.common - a.broken))[0];

  /** Encoding of a text file's bytes, or null when unsure. */
  function detect(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
    if (isUtf8(bytes)) return 'utf-8';
    const start = bytes.findIndex(b => b >= 0x80);
    const top = best(bytes.subarray(start, start + SAMPLE));
    return top.everyday > 0.7 && top.common > 0.08 && top.broken < 0.02 ? top.encoding : null;
  }

  /** Encoding shared by a list of raw file names, or null. Names are short, so they are judged together. */
  function detectNames(names) {
    const odd = names.filter(n => n.some(b => b >= 0x80));
    if (!odd.length) return null;
    if (odd.every(isUtf8)) return 'utf-8';
    const joined = new Uint8Array(odd.flatMap(n => [...n, 0x0a]));
    const top = best(joined);
    return top.everyday > 0.7 && top.broken === 0 ? top.encoding : null;
  }

  const decode = (bytes, encoding) => new TextDecoder(encoding).decode(bytes);

  globalThis.Encoding = {
    detect, detectNames, decode,
    label: { 'utf-8': 'UTF-8', 'utf-16le': 'UTF-16', 'utf-16be': 'UTF-16', gb18030: 'GBK', big5: 'Big5' },
  };
})();
