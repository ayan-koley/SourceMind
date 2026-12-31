import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareTextParagraphs } from '../src/modules/text/chunking/semantic-splitter.js';
import { agenticChunk, validateGrouping } from '../src/modules/text/chunking/agentic-chunker.js';

test('prepares text paragraphs with ordered IDs and no page metadata', async () => {
  const paragraphs = await prepareTextParagraphs('First paragraph.\r\n\r\nSecond paragraph.\r\n\r\n  ');
  assert.deepEqual(paragraphs, [
    { id: 0, text: 'First paragraph.' },
    { id: 1, text: 'Second paragraph.' },
  ]);
});

test('splits long text into bounded non-overlapping units', async () => {
  const paragraphs = await prepareTextParagraphs('a'.repeat(2200));
  assert.ok(paragraphs.every(p => p.text.length <= 900));
  assert.equal(paragraphs.map(p => p.text).join(''), 'a'.repeat(2200));
});

test('groups text without inventing PDF page locations', async () => {
  const paragraphs = await prepareTextParagraphs('First paragraph.\n\nRelated example.');
  const chunks = validateGrouping(paragraphs, {
    chunks: [{ paragraphIds: [0, 1], title: 'Topic', topics: ['Topic'] }],
  });
  assert.equal(chunks[0]?.content, 'First paragraph.\n\nRelated example.');
  assert.equal(chunks[0]?.pageNumber, undefined);
  assert.equal(chunks[0]?.pageEndNumber, undefined);
});

test('empty text needs no model call', async () => {
  assert.deepEqual(await agenticChunk(await prepareTextParagraphs('  ')), []);
});
