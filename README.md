# Notes Web

Vue 3 client for [Notes Backend](https://github.com/simon-hale/NotesBackend). Browse files, upload directly to OSS and preview PDF, Markdown and Office documents.

## Configure and build

Create the ignored file `src/config/index.js` once. For a same-origin deployment, use

```js
export const BASE_URL = ''
```

For a separate API origin, use an HTTPS origin without a trailing slash or API path. The client appends `/api/`. Keep the web origin in the backend CORS allowlist and the OSS bucket CORS rules. The browser uses cookies and CSRF tokens for API requests.

Run these commands from the repository root.

```sh
npm ci
npm run build
```

## Deploy and verify

1. Keep the existing local configuration and save the previous deployed web build.
2. Complete the [backend upgrade](https://github.com/simon-hale/NotesBackend#install-or-upgrade) first. Serve the contents of `dist/` over HTTPS. Preserve the `/api/` prefix when proxying requests.
3. Reload the site and test login, upload, preview, download, search and restore.

## Files

- In the upload dialog, tap or drag between **Folder** and **File**. Arrow keys, Home and End also work. A canceled drag keeps the current form.
- Choose **Select files** in the disk toolbar. Shift-click to select a range, use Ctrl+A or ⌘A to select all files in the current folder, and press Escape to leave selection mode. Moving to Trash requires confirmation. Selections larger than 200 files are processed in successive transactions.
- One file downloads directly. Multiple files are streamed from OSS into a ZIP in the browser. Keep the disk page open until packing finishes. Browsers without a save picker buffer at most 256 MiB per archive. The existing OSS CORS rules for preview GET requests are reused.
- Search lists files and folders together and shows Trash separately. A folder opens directly. A file is highlighted in its parent folder. Search supports space-separated keywords, ordered abbreviations, pinyin, pinyin initials and minor typos in longer words. Each group loads up to 24 items at a time.
- Moving a file to Trash keeps its contents. Restore opens its destination and highlights the file. Missing folders are rebuilt and existing files are preserved.
- If another device deletes the open directory, refresh shows an error. Choose Home to reload the root.
- **Restore all** and **Empty Trash** apply to all pages and require confirmation. If the contents change, check the new count and confirm again. Permanent deletion and account deletion cannot be undone.

## Browser compatibility

Keep component styles native. `src/compat/` tests rendered color values at startup because some older WebViews accept `color-mix()` but lose the color inside borders or shadows. The PostCSS hook retains the source values for those declarations. Only affected engines resolve the app's sRGB mixes on theme changes and when route styles load. No browser version list or extra deployment step is needed.
