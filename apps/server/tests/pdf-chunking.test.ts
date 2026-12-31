import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGrouping } from '../src/modules/pdf/chunking/agentic-chunker.js';
import { prepareParagraphs } from '../src/modules/pdf/chunking/semantic-splitter.js';

const paragraphs = [
  { id: 0, pageNumber: 1, text: 'First explanation.' },
  { id: 1, pageNumber: 2, text: 'Related example.' },
  { id: 2, pageNumber: 3, text: 'Another topic.' },
];
const group = (paragraphIds: number[]) => ({ paragraphIds, title: 'Topic', topics: ['Topic'] });

test('preserves original text and page range across pages', () => {
  const chunks = validateGrouping(paragraphs, { chunks: [group([0, 1]), group([2])] });
  assert.equal(chunks[0]?.content, 'First explanation.\n\nRelated example.');
  assert.equal(chunks[0]?.pageNumber, 1);
  assert.equal(chunks[0]?.pageEndNumber, 2);
  assert.equal(chunks[1]?.pageNumber, 3);
});

test('rejects missing, duplicate, invented and reordered IDs', () => {
  for (const ids of [[0, 1], [0, 1, 1], [0, 1, 9], [1, 0, 2]]) {
    assert.throws(() => validateGrouping(paragraphs, { chunks: [group(ids)] }));
  }
});

test('rejects oversized chunks', () => {
  assert.throws(() => validateGrouping([{ id: 0, pageNumber: 1, text: 'x'.repeat(3001) }], {
    chunks: [group([0])],
  }));
});

test('splitting skips blank pages and retains original page numbers', async () => {
  const units = await prepareParagraphs([
    { pageNumber: 1, text: 'First page.' },
    { pageNumber: 2, text: '  ' },
    { pageNumber: 3, text: 'A'.repeat(1800) },
  ]);
  assert.deepEqual(units.map(p => p.id), units.map((_, i) => i));
  assert.equal(units[0]?.pageNumber, 1);
  assert.ok(units.slice(1).every(p => p.pageNumber === 3 && p.text.length <= 900));
});
