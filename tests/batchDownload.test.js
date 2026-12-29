/* global globalThis */
import assert from 'node:assert/strict';
import test from 'node:test';
import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js/lib/zip-core-custom.js';
import { writeZip } from '../src/views/file/batchDownload.js';

const files = [
  { id: 1, name: 'a:b.txt', revision: '9007199254740993' },
  { id: 2, name: 'a_b.txt', revision: '0' },
];
const sign = (id, revision) => 'data:text/plain,' + id + '-' + revision;
const idle = () => {};

test('keeps both colliding names and signs each selected revision without rounding', async () => {
  const zip = await writeZip(files, null, new AbortController().signal, sign, idle, 'limit');
  const reader = new ZipReader(new BlobReader(zip), { useWebWorkers: false });
  try {
    const entries = await reader.getEntries();
    assert.deepEqual(entries.map(entry => entry.filename), ['a_b.txt', '1-a_b.txt']);
    for (const [i, entry] of entries.entries()) {
      const text = await entry.getData(new TextWriter(), { checkSignature: true });
      assert.equal(text, files[i].id + '-' + files[i].revision);
    }
  } finally {
    await reader.close();
  }
});

for (const [status, length] of [[206, 3], [200, 4]]) {
  test('aborts the output on a partial response or size mismatch (' + status + ')', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response('abc', {
      status, headers: { 'Content-Length': String(length) },
    }));
    const events = [];
    const handle = { createWritable: () => new WritableStream({
      abort() { events.push('abort'); },
      close() { events.push('close'); },
    }) };
    await assert.rejects(writeZip(files, handle, new AbortController().signal, sign, idle, 'limit'));
    assert.deepEqual(events, ['abort']);
  });
}

test('cancel during signing prevents the next object request', async t => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, 'fetch');
  const cancel = (id, revision, signal) => {
    assert.equal(signal, controller.signal);
    controller.abort();
    return sign(id, revision);
  };
  await assert.rejects(writeZip(files, null, controller.signal, cancel, idle, 'limit'), { name: 'AbortError' });
  assert.equal(request.mock.callCount(), 0);
});
