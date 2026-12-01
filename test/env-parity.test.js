import assert from 'node:assert/strict';
import test from 'node:test';

import { compareEnv, parseEnv } from '../src/index.js';

test('parses simple keys and values', () => {
  const vars = parseEnv('HOST=localhost\nPORT=3000\n');
  assert.equal(vars.get('HOST'), 'localhost');
  assert.equal(vars.get('PORT'), '3000');
  assert.equal(vars.size, 2);
});

test('ignores comments and blank lines', () => {
  const vars = parseEnv('# a comment\n\n   \nAPI_KEY=abc\n');
  assert.deepEqual([...vars.keys()], ['API_KEY']);
});

test('keeps a hash that is inside a value', () => {
  const vars = parseEnv('URL=http://example.com/#frag\n');
  assert.equal(vars.get('URL'), 'http://example.com/#frag');
});

test('handles the export prefix', () => {
  const vars = parseEnv('export NODE_ENV=production\n');
  assert.equal(vars.get('NODE_ENV'), 'production');
});

test('strips matching quotes', () => {
  const vars = parseEnv('A="hello world"\nB=\'single\'\n');
  assert.equal(vars.get('A'), 'hello world');
  assert.equal(vars.get('B'), 'single');
});

test('unwraps escaped newlines in double quoted values', () => {
  const vars = parseEnv('KEY="line one\\nline two"\n');
  assert.equal(vars.get('KEY'), 'line one\nline two');
});

test('keeps an equals sign that is part of the value', () => {
  const vars = parseEnv('BASE64=abc==\n');
  assert.equal(vars.get('BASE64'), 'abc==');
});

test('treats an empty assignment as an empty string', () => {
  const vars = parseEnv('EMPTY=\n');
  assert.equal(vars.get('EMPTY'), '');
  assert.equal(vars.has('EMPTY'), true);
});

test('reports missing keys', () => {
  const result = compareEnv('A=1\nB=2\nC=3\n', 'A=1\n');
  assert.deepEqual(result.missing, ['B', 'C']);
  assert.deepEqual(result.blank, []);
  assert.equal(result.total, 3);
  assert.equal(result.ok, false);
});

test('reports keys that are present but blank', () => {
  const result = compareEnv('TOKEN=secret\n', 'TOKEN=\n');
  assert.deepEqual(result.blank, ['TOKEN']);
  assert.deepEqual(result.missing, []);
  assert.equal(result.ok, false);
});

test('does not treat a blank key as blank when the reference is blank too', () => {
  const result = compareEnv('OPTIONAL=\n', 'OPTIONAL=\n');
  assert.deepEqual(result.blank, []);
  assert.equal(result.ok, true);
});

test('lists keys only present in the real file', () => {
  const result = compareEnv('A=1\n', 'A=1\nEXTRA=2\n');
  assert.deepEqual(result.extra, ['EXTRA']);
  assert.equal(result.ok, true);
  assert.equal(compareEnv('A=1\n', 'A=1\nEXTRA=2\n', { strict: true }).ok, false);
});

test('a perfect match is ok', () => {
  const result = compareEnv('A=1\nB=two\n', 'A=1\nB=two\n');
  assert.deepEqual(result, { missing: [], blank: [], extra: [], total: 2, ok: true });
});

test('results are sorted so output is stable', () => {
  const result = compareEnv('Z=1\nA=2\nM=3\n', '');
  assert.deepEqual(result.missing, ['A', 'M', 'Z']);
});

test('comments in the reference are not counted as keys', () => {
  const result = compareEnv('# docs only\nA=1\n', 'A=1\n');
  assert.equal(result.total, 1);
  assert.equal(result.ok, true);
});
