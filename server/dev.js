// Local server. On Vercel, api/index.js serves the same app as a serverless function.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app, { processDue } from './app.js';

// In `npm run dev` the API must stay on 5000 (Vite proxies /api there), even if PORT is set for the web server.
const PORT = process.env.npm_lifecycle_event === 'dev' ? 5000 : process.env.PORT || 5000;
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// `npm start` after `npm run build` serves the built frontend too.
app.use(express.static(dist));
app.get(/^(?!\/api).*/, (req, res, next) => res.sendFile(path.join(dist, 'index.html'), (err) => err && next()));

app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));

// Local scheduler: send due emails every minute.
setInterval(() => processDue().then((r) => r.sent && console.log(`Scheduler sent ${r.sent} email(s)`)).catch((e) => console.error('Scheduler:', e.message)), 60_000);
