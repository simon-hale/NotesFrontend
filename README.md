# Notes-Frontend

This is the frontend of my personal cloud storage project *Notes*. 

Frontend architecture: Vue3.

Yes, it handles user interactions and, thanks to the work of predecessors, enables online preview of PDF, Markdown, and Office files.

I’m grateful for the plugins they developed. And I’ll summarize their contributions later; as you know, I’m quite busy at the moment. 

## Configuration

Create `src/config/index.js` locally. Git ignores the `src/config/` directory. For a deployment where the web app and API share an HTTPS origin, use the following setting.

```js
export const BASE_URL = ''
```

The client appends `/api/` to the base URL. If you set the origin explicitly, use a value such as `https://notes.example.com` without a trailing slash or API path. Keep the backend's `CORS_ALLOWED_ORIGINS` aligned with the web origin.

## Build

From the repository root, install the locked dependencies and build the production files.

```bash
npm ci
npm run build
```

Serve `dist/` over HTTPS. Route `/api/` to the [backend](https://github.com/simon-hale/NotesBackend) with the prefix intact. Allow the web origin in the OSS bucket's CORS rules for direct uploads. The browser obtains temporary credentials from the backend.
