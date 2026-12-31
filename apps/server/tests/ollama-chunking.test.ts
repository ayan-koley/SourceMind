import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { agenticChunk } from '../src/modules/text/chunking/agentic-chunker.js';

test('Ollama structured response produces validated chunks with PDF locations', async () => {
  let requestBody: any;
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const part of req) body += part;
    requestBody = JSON.parse(body);
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      model: 'test-model',
      message: { role: 'assistant', content: JSON.stringify({
        chunks: [{ paragraphIds: [0, 1], title: 'Topic', topics: ['Topic'] }],
      }) },
      done: true,
    }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const previousUrl = process.env.OLLAMA_BASE_URL;
  const previousModel = process.env.OLLAMA_MODEL;
  try {
    process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:' + address.port;
    process.env.OLLAMA_MODEL = 'test-model';
    const chunks = await agenticChunk([
      { id: 0, text: 'First.', pageNumber: 1 },
      { id: 1, text: 'Second.', pageNumber: 2 },
    ]);
    assert.equal(requestBody.model, 'test-model');
    assert.ok(requestBody.format);
    assert.deepEqual(chunks, [{
      paragraphIds: [0, 1], title: 'Topic', topics: ['Topic'],
      content: 'First.\n\nSecond.', pageNumber: 1, pageEndNumber: 2,
    }]);
  } finally {
    if (previousUrl === undefined) delete process.env.OLLAMA_BASE_URL;
    else process.env.OLLAMA_BASE_URL = previousUrl;
    if (previousModel === undefined) delete process.env.OLLAMA_MODEL;
    else process.env.OLLAMA_MODEL = previousModel;
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
