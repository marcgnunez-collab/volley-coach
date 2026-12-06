'use strict';
// Read the actual browser-loaded CAS writer after the V20.7.40 extraction.
// This helper does not mock or replace production behaviour.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const ID = 'v962-cloud-efficient-runtime';
const FILE = 'inline-v962-cloud-efficient-runtime.js';
const SHA256 = '0abd546c0066fd0f5c6b743e53915d6276267d71a85d156ffe6272ea9f657ccf';

module.exports = function productionCasSource() {
  const html = require('../../scripts/html-source.mjs').readIndexHtml(require('node:path').resolve(__dirname,'../..'));
  const tags = [...html.matchAll(/<script\b[^>]*>/g)]
    .map(match => match[0])
    .filter(tag => tag.includes('id="' + ID + '"'));
  assert.equal(tags.length, 1, 'Expected one active production CAS script tag');
  assert.equal(tags[0], '<script id="' + ID + '" src="./' + FILE + '">',
    'Production HTML must load the external CAS writer synchronously');
  assert.ok(html.indexOf('id="vc2011-durable-journal"') < html.indexOf('id="' + ID + '"'),
    'Journal must load before the production CAS writer');
  const source = fs.readFileSync(path.join(root, FILE), 'utf8');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'), SHA256,
    'Tests must exercise the exact, byte-preserved production CAS engine');
  return source;
};
