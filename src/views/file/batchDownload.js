import { ZipWriter } from '@zip.js/zip.js/lib/zip-core-custom.js';

const MAX_BUFFERED = 256 * 1024 * 1024;

function archiveName(file, used) {
  const name = file.name.replace(/[\\/:*?"<>|]/g, '_').replace(/[. ]+$/, '') || 'file';
  let candidate = name;
  let n = 1;
  while (used.has(candidate.toLowerCase())) candidate = n++ + '-' + name;
  used.add(candidate.toLowerCase());
  return candidate;
}

// Sign each object just before reading it. Never buffer the entire archive on browsers with a file picker.
export async function writeZip(files, handle, signal, getUrl, progress, tooLarge) {
  signal.throwIfAborted();
  const chunks = [];
  let bytes = 0;
  const output = handle ? await handle.createWritable() : new WritableStream({
    write(chunk) {
      bytes += chunk.length;
      if (bytes > MAX_BUFFERED) throw new Error(tooLarge);
      chunks.push(chunk);
    },
  });
  try {
    const zip = new ZipWriter(output, { level: 0, useWebWorkers: false });
    const used = new Set();
    for (const [index, file] of files.entries()) {
      signal.throwIfAborted();
      progress(index + 1);
      const url = await getUrl(file.id, file.revision, signal);
      signal.throwIfAborted();
      const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      // These requests never ask for a range. A 206 would silently produce a truncated entry.
      if (response.status !== 200 || !response.body) {
        await response.body?.cancel();
        throw new Error();
      }
      const size = response.headers.get('content-length');
      if (!handle && bytes + Number(size) > MAX_BUFFERED) {
        await response.body.cancel();
        throw new Error(tooLarge);
      }
      const entry = await zip.add(archiveName(file, used), response.body, { signal });
      if (size !== null && !response.headers.has('content-encoding') && entry.uncompressedSize !== Number(size)) {
        throw new Error();
      }
    }
    signal.throwIfAborted();
    await zip.close();
    if (!handle) return new Blob(chunks, { type: 'application/zip' });
  } catch (error) {
    await output.abort().catch(() => {});
    throw error;
  }
}
