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

- Search lists active and trashed files separately. Continuous matches come first. Short queries also match characters in order. Each group loads up to 24 files at a time.
- Moving a file to Trash keeps its contents. Restore opens its destination and highlights the file. Missing folders are rebuilt and existing files are preserved.
- If another device deletes the open directory, refresh shows an error. Choose Home to reload the root.
- Permanent deletion is available in Trash. Deleting the account also removes the account itself and all files in Trash.
