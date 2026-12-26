/* Interface text. Chinese is the default; the choice of language is remembered in this browser. */
(() => {
  const zh = {
    other: 'English',
    title: 'ZIP 和 RAR 在线解压',
    heading: '解压 ZIP 或 RAR',
    intro: '压缩包只在本机打开，绝不会上传。',
    choose: '选择压缩包',
    drop: '或将 .zip、.rar 文件拖到这里',
    empty: '压缩包里的文件会显示在这里。',
    passwordField: '压缩包密码',
    unlock: '解锁',
    all: '全部打包下载（ZIP）',
    filter: '筛选文件',
    encoding: '中文编码',
    auto: '自动识别并保存为 UTF-8',
    gbk: '按简体中文（GBK）读取',
    big5: '按繁体中文（Big5）读取',
    keep: '保留原编码',
    unpacking: name => `正在解压 ${name}…`,
    emptyArchive: '这个压缩包是空的。',
    summary: (count, size) => `共 ${count} 个文件，解压后 ${size}`,
    download: '下载',
    downloadFile: path => `下载 ${path}`,
    preview: '预览',
    noMatch: '没有匹配的文件。',
    saving: '正在保存…',
    zipNote: '部分类型的文件无法在此单独保存，会放在一个小的 ZIP 里下载。',
    unknownEncoding: '无法识别文本编码，按原样保存',
    converted: encoding => `已从 ${encoding} 转为 UTF-8`,
    unreadable: count => `，${count} 个字符无法识别`,
    separator: '，',
    busy: '还有一个下载在等待确认，请先处理后再试。',
    failed: '当前页面无法下载，请尝试在浏览器中打开。',
    password: '这个压缩包已加密，请输入密码。',
    wrong: '密码不正确，请重试。',
    damaged: '压缩包已损坏或不完整，无法解压。',
    split: '这是分卷压缩包的其中一卷，这里无法打开。请使用单个文件的压缩包。',
    big: '解压后的文件超过 500 MB，浏览器无法处理。',
    kind: '这不是 ZIP 或 RAR 文件，请选择 .zip 或 .rar 文件。',
  };

  const en = {
    other: '中文',
    title: 'Zip and RAR unpacker',
    heading: 'Unpack a ZIP or RAR',
    intro: 'Your archive is opened on this device and is never uploaded.',
    choose: 'Choose an archive',
    drop: 'or drop a .zip or .rar here',
    empty: 'The files inside will be listed here.',
    passwordField: 'Archive password',
    unlock: 'Unlock',
    all: 'Download all as ZIP',
    filter: 'Filter files',
    encoding: 'Chinese text',
    auto: 'Detect and save as UTF-8',
    gbk: 'Read as Simplified (GBK)',
    big5: 'Read as Traditional (Big5)',
    keep: 'Keep the original encoding',
    unpacking: name => `Unpacking ${name}…`,
    emptyArchive: 'This archive is empty.',
    summary: (count, size) => `${count} ${count === 1 ? 'file' : 'files'}, ${size} unpacked`,
    download: 'Download',
    downloadFile: path => `Download ${path}`,
    preview: 'Preview',
    noMatch: 'No files match.',
    saving: 'Saving…',
    zipNote: 'Some file types can’t be saved on their own here, so those download inside a small ZIP.',
    unknownEncoding: 'unknown text encoding, saved as is',
    converted: encoding => `${encoding} converted to UTF-8`,
    unreadable: count => `, ${count} unreadable ${count === 1 ? 'character' : 'characters'}`,
    separator: ', ',
    busy: 'Another download is waiting for your answer. Finish it, then try again.',
    failed: 'The download didn’t work in this view. Try opening the page in a browser.',
    password: 'This archive is locked. Enter its password to open it.',
    wrong: 'That password didn’t work. Try again.',
    damaged: 'This archive is damaged or incomplete, so it couldn’t be unpacked.',
    split: 'This is one part of a split archive. Those can’t be opened here; use an archive in a single file.',
    big: 'The files inside add up to more than 500 MB, which is too much to unpack in a browser.',
    kind: 'That isn’t a ZIP or RAR file. Choose a file ending in .zip or .rar.',
  };

  const languages = { zh, en };
  let language = 'zh';
  try { if (localStorage.getItem('language') === 'en') language = 'en'; } catch {}

  const t = (key, ...values) => {
    const text = languages[language][key];
    return typeof text === 'function' ? text(...values) : text;
  };

  // Fills in the fixed text of the page.
  function apply() {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    document.title = t('title');
    for (const e of document.querySelectorAll('[data-i18n]')) e.textContent = t(e.dataset.i18n);
    for (const e of document.querySelectorAll('[data-i18n-label]')) {
      e.setAttribute('aria-label', t(e.dataset.i18nLabel));
      e.placeholder = t(e.dataset.i18nLabel);
    }
  }

  function toggle() {
    language = language === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('language', language); } catch {}
    apply();
  }

  globalThis.I18n = { t, apply, toggle, languages };
})();
