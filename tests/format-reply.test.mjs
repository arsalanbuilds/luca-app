import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReply } from '../src/lib/format-reply.ts';

test('removes decorative Markdown while retaining the message', () => {
  assert.equal(formatReply('Hey!\n\n---\n\nTry **one thing** today.'), 'Hey!\n\nTry one thing today.');
  assert.equal(formatReply('## A hint\nTry *counting* slowly.'), 'A hint\nTry counting slowly.');
});

test('preserves meaningful mathematical symbols and ordinary punctuation', () => {
  assert.equal(formatReply('Try 2 * 3 * 4 = 24, then x = -3.'), 'Try 2 * 3 * 4 = 24, then x = -3.');
});
