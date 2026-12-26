// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
require('../js/encoding.js');
const { detect, detectNames, decode } = globalThis.Encoding;
const hex = s => new Uint8Array(Buffer.from(s, 'hex'));

const SIMPLIFIED = '（第一章）他说这个国家的人都不知道，我们来了以后就会看到的。';
const TRADITIONAL = '他說這個國家的人都不知道，我們來了以後就會看到的。';
const gbk = hex('a3a8b5dad2bbd5c2a3a9cbfbcbb5d5e2b8f6b9fabcd2b5c4c8cbb6bcb2bbd6aab5c0a3acced2c3c7c0b4c1cbd2d4baf3becdbbe1bfb4b5bdb5c4a1a3');
const big5 = hex('a54cbba1b36fadd3b0eaae61aabaa448b3a3a4a3aabeb944a141a7daadcca8d3a446a548abe1b44eb77cacdda8ecaabaa143');

test('detects and decodes GBK', () => {
  assert.equal(detect(gbk), 'gb18030');
  assert.equal(decode(gbk, 'gb18030'), SIMPLIFIED);
});
test('detects and decodes Big5', () => {
  assert.equal(detect(big5), 'big5');
  assert.equal(decode(big5, 'big5'), TRADITIONAL);
});
test('recognises Unicode', () => {
  assert.equal(detect(new TextEncoder().encode(SIMPLIFIED)), 'utf-8');
  assert.equal(detect(new TextEncoder().encode('plain text')), 'utf-8');
  assert.equal(detect(hex('fffe2d4e')), 'utf-16le');
});
test('leaves other languages alone', () => {
  assert.equal(detect(hex('4c27e974e9206465726e6965722c206c6520636166e920e974616974206665726de920e0204f726ce9616e732e')), null); // French, Latin-1
  assert.equal(detect(hex('82b182ea82cd93fa967b8cea82cc8365834c8358836782c582b781428e8482cd8a7790b682c582b78142')), null); // Japanese, Shift_JIS
  assert.equal(detect(hex('bec8b3e7c7cfbcbcbfe42e20c0ccb0cdc0ba20c7d1b1b9beee20b9aec0e5c0d4b4cfb4d92e')), null); // Korean, EUC-KR
});
test('detects short file names', () => {
  assert.equal(detectNames([hex('d0a1cbb52fb5dad2bbd5c22e747874')]), 'gb18030');
  assert.equal(detectNames([hex('a470bba12fb2c4a440b3b92e747874')]), 'big5');
  assert.equal(detectNames([new TextEncoder().encode('a.txt')]), null);
});
