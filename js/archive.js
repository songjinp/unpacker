/* Opens ZIP and RAR archives held in memory.
 * Archive.open(bytes, password) resolves to [{ path, rawName, data }].
 * rawName is set only when a ZIP doesn't say which encoding its file names use.
 * Errors carry a code: password, wrong, damaged, split, big or kind. */
(() => {
  const MAX_UNPACKED = 500 * 1024 * 1024;
  const fail = code => Object.assign(new Error(code), { code });

  zip.configure({ useWebWorkers: false });

  async function openZip(bytes, password) {
    const reader = new zip.ZipReader(new zip.Uint8ArrayReader(bytes), { password: password || undefined });
    let entries;
    try {
      entries = (await reader.getEntries()).filter(e => !e.directory);
    } catch (e) {
      throw fail(/split/i.test(e.message) ? 'split' : 'damaged');
    }
    if (entries.some(e => e.encrypted) && !password) throw fail('password');
    if (entries.reduce((n, e) => n + e.uncompressedSize, 0) > MAX_UNPACKED) throw fail('big');

    const files = [];
    for (const e of entries) {
      try {
        const data = await e.getData(new zip.Uint8ArrayWriter(), { checkSignature: true });
        files.push({ path: e.filename, rawName: e.filenameUTF8 ? null : e.rawFilename, data });
      } catch {
        throw fail(e.encrypted ? 'wrong' : 'damaged');
      }
    }
    return files;
  }

  async function openRar(bytes, password) {
    // An extractor can be read through once, so listing and extracting each get their own.
    const extractor = () => unrar.createExtractorFromData({ wasmBinary: unrar.wasm, data: bytes, password });
    try {
      const list = (await extractor()).getFileList();
      if (list.arcHeader.flags.volume) throw fail('split');
      let locked = list.arcHeader.flags.headerEncrypted, total = 0;
      for (const h of list.fileHeaders) {
        locked ||= h.flags.encrypted;
        total += h.unpSize;
      }
      if (locked && !password) throw fail('password');
      if (total > MAX_UNPACKED) throw fail('big');

      const files = [];
      for (const f of (await extractor()).extract().files) {
        // Links have no contents of their own, so they are skipped.
        if (!f.fileHeader.flags.directory && f.extraction) {
          files.push({ path: f.fileHeader.name, rawName: null, data: f.extraction });
        }
      }
      return files;
    } catch (e) {
      if (e.code) throw e;
      if (e.reason === 'ERAR_MISSING_PASSWORD') throw fail('password');
      if (e.reason === 'ERAR_BAD_PASSWORD' || password) throw fail('wrong');
      throw fail('damaged');
    }
  }

  async function open(bytes, password) {
    const signature = String.fromCharCode(...bytes.subarray(0, 4));
    if (signature === 'Rar!') return openRar(bytes, password);
    if (/^PK(\x03\x04|\x05\x06|\x07\x08)/.test(signature)) return openZip(bytes, password);
    throw fail('kind');
  }

  /** Packs [{ path, data }] into a ZIP blob. */
  async function pack(files) {
    const writer = new zip.ZipWriter(new zip.BlobWriter('application/zip'));
    for (const f of files) await writer.add(f.path, new zip.Uint8ArrayReader(f.data));
    return writer.close();
  }

  globalThis.Archive = { open, pack };
})();
