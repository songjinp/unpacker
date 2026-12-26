/* The page itself: choosing an archive, listing its files and saving them. */
(() => {
  const $ = id => document.getElementById(id);

  // Text formats that are safe to convert. Formats that name their own encoding (HTML, XML) or
  // are read by programs expecting the original one (.bat, .ini) are left alone.
  const TEXT = new Set('txt text md csv tsv srt ass ssa lrc vtt log nfo'.split(' '));
  const PREVIEW_CHARS = 600;

  const MESSAGES = {
    password: 'This archive is locked. Enter its password to open it.',
    wrong: 'That password didn’t work. Try again.',
    damaged: 'This archive is damaged or incomplete, so it couldn’t be unpacked.',
    split: 'This is one part of a split archive. Those can’t be opened here; use an archive in a single file.',
    big: 'The files inside add up to more than 500 MB, which is too much to unpack in a browser.',
    kind: 'That isn’t a ZIP or RAR file. Choose a file ending in .zip or .rar.',
  };

  let source = null;   // the chosen File
  let entries = [];    // what Archive.open returned
  let files = [];      // entries as shown and saved: { path, data, note, text }
  let job = 0;         // guards against a slow archive finishing after a newer one

  // ---- Saving. Inside claude.ai, saves go through its download service; elsewhere a normal link works.
  const hosted = !!window.claude?.use;
  const service = hosted ? claude.use('downloads').catch(() => null) : null;
  const SERVICE_TYPES = new Set('gif png jpg jpeg webp mp4 webm txt json md docx pptx epub csv ttf html svg pdf xlsx zip fig ics mp3 m4a tif tiff otf woff2 psd ai sketch step stp stl 3mf'.split(' '));

  async function save(filename, blob) {
    if (hosted) {
      const downloads = await service;
      if (!downloads) throw new Error('Downloads unavailable');
      return downloads.save({ filename, data: blob });
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  async function whileSaving(button, action) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Saving…';
    say('');
    try {
      await action();
    } catch (e) {
      if (e.code === 'rate_limited') say('Another download is waiting for your answer. Finish it, then try again.', true);
      else if (e.code !== 'declined') say('The download didn’t work in this view. Try opening the page in a browser.', true);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  const saveOne = (file, button) => whileSaving(button, async () => {
    const name = file.path.split('/').pop();
    if (hosted && (!SERVICE_TYPES.has(extension(name)) || !file.data.length)) {
      return save(name + '.zip', await Archive.pack([{ path: name, data: file.data }]));
    }
    return save(name, new Blob([file.data]));
  });

  // ---- Helpers
  const extension = path => /\.([^./]+)$/.exec(path)?.[1].toLowerCase() || '';
  const size = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

  function say(text, bad) {
    $('msg').textContent = text;
    $('msg').className = bad ? 'bad' : '';
    $('msg').hidden = !text;
  }

  // Drops absolute paths and "..", so nothing can be saved outside the folder it is unpacked into.
  const cleanPath = path => path.replace(/\\/g, '/').split('/')
    .map(s => s.replace(/[\x00-\x1f:]/g, '_').trim())
    .filter(s => s && s !== '.' && s !== '..').join('/') || 'unnamed';

  function el(tag, text, props) {
    return Object.assign(document.createElement(tag), { textContent: text ?? '' }, props);
  }

  // ---- Opening
  async function run(password) {
    const mine = ++job;
    entries = [];
    $('out').hidden = $('pw').hidden = true;
    say('Unpacking ' + source.name + '…');
    try {
      const bytes = new Uint8Array(await source.arrayBuffer());
      await new Promise(r => setTimeout(r, 20)); // let the message paint first
      const opened = await Archive.open(bytes, password);
      if (mine !== job) return;
      entries = opened;
      // Detected once here, since reading a big text file twice is slow.
      for (const e of entries) e.detected = TEXT.has(extension(e.path)) ? Encoding.detect(e.data) : null;
      show();
    } catch (e) {
      if (mine !== job) return;
      if (!e.code) console.error(e);
      say(MESSAGES[e.code] || MESSAGES.damaged, e.code !== 'password');
      if (e.code === 'password' || e.code === 'wrong') {
        $('pw').hidden = false;
        $('pass').value = '';
        $('pass').focus();
      }
    }
  }

  function show() {
    if (!entries.length) return say('This archive is empty.');
    say('');
    $('enc').value = 'auto';
    $('q').value = '';
    $('q').hidden = entries.length < 9;
    // The encoding choice only matters when there is text or a file name it could change.
    $('encoding').hidden = !entries.some(e => e.rawName?.some(b => b >= 0x80) || TEXT.has(extension(e.path)) && e.detected !== 'utf-8');
    $('out').hidden = false;
    $('name').textContent = source.name;
    $('note').textContent = hosted && entries.some(e => !SERVICE_TYPES.has(extension(e.path)))
      ? 'Some file types can’t be saved on their own here, so those download inside a small ZIP.' : '';
    prepare();
  }

  // Applies the chosen encoding to file names and text, then redraws.
  function prepare() {
    const choice = $('enc').value; // auto, gb18030, big5 or keep
    const forced = choice === 'gb18030' || choice === 'big5' ? choice : null;
    const nameEncoding = forced || Encoding.detectNames(entries.map(e => e.rawName).filter(Boolean));
    const used = new Set();

    files = entries.map(entry => {
      let path = cleanPath(entry.rawName && nameEncoding ? Encoding.decode(entry.rawName, nameEncoding) : entry.path);
      const original = path;
      for (let n = 2; used.has(path.toLowerCase()); n++) path = original.replace(/(\.[^./]*)?$/, x => ` (${n})` + x);
      used.add(path.toLowerCase());

      const file = { path, data: entry.data, note: '', text: null };
      if (!TEXT.has(extension(path))) return file;
      // A manual choice overrides only text that isn't already Unicode.
      const encoding = /^utf/.test(entry.detected || '') ? entry.detected : forced || entry.detected;
      if (!encoding) return Object.assign(file, { note: 'unknown text encoding, saved as is' });
      const text = Encoding.decode(entry.data, encoding);
      file.text = text.slice(0, PREVIEW_CHARS);
      if (encoding === 'utf-8') return file;
      if (choice === 'keep') return Object.assign(file, { note: Encoding.label[encoding] });
      const lost = text.split('\ufffd').length - 1;
      file.data = new TextEncoder().encode(text);
      file.note = `${Encoding.label[encoding]} converted to UTF-8` + (lost ? `, ${lost} unreadable ${lost === 1 ? 'character' : 'characters'}` : '');
      return file;
    }).sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));

    $('sum').textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'}, ${size(files.reduce((n, f) => n + f.data.length, 0))} unpacked`;
    draw();
  }

  function row(file) {
    const li = el('li'), info = el('div'), slash = file.path.lastIndexOf('/');
    info.append(el('span', file.path.slice(slash + 1)));
    info.append(el('small', [slash > 0 && file.path.slice(0, slash), size(file.data.length), file.note].filter(Boolean).join(', ')));
    if (file.text) {
      const details = el('details');
      details.append(el('summary', 'Preview'), el('pre', file.text));
      info.append(details);
    }
    const button = el('button', 'Download');
    button.setAttribute('aria-label', 'Download ' + file.path);
    button.onclick = () => saveOne(file, button);
    li.append(info, button);
    return li;
  }

  function draw() {
    const query = $('q').value.trim().toLowerCase();
    const matches = files.filter(f => f.path.toLowerCase().includes(query));
    $('list').replaceChildren(...(matches.length ? matches.map(row) : [el('li', 'No files match.')]));
  }

  // ---- Events
  function take(file) {
    if (!file) return;
    source = file;
    run('');
  }
  $('file').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
  $('pw').onsubmit = e => { e.preventDefault(); if ($('pass').value) run($('pass').value); };
  $('enc').onchange = prepare;
  $('q').oninput = draw;
  $('all').onclick = e => whileSaving(e.currentTarget, async () =>
    save(source.name.replace(/\.[^.]+$/, '') + '-unpacked.zip', await Archive.pack(files)));

  let depth = 0; // dragenter and dragleave also fire for child elements
  const hover = on => $('drop').classList.toggle('over', on);
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('dragenter', () => { depth++; hover(true); });
  addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; hover(false); } });
  addEventListener('drop', e => { e.preventDefault(); depth = 0; hover(false); take(e.dataTransfer.files[0]); });
})();
