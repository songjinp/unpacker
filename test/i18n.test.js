const test = require('node:test');
const assert = require('node:assert');
require('../js/i18n.js');
const { languages, t } = globalThis.I18n;

test('Chinese is the default', () => assert.equal(t('download'), '下载'));
test('both languages have the same text', () =>
  assert.deepEqual(Object.keys(languages.zh).sort(), Object.keys(languages.en).sort()));
