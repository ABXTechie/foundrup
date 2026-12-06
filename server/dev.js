// Local server. On Vercel, api/index.js serves the same app as a serverless function.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import app from './app.js';

const PORT = process.env.PORT || 5000;
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// `npm start` after `npm run build` serves the built frontend too.
app.use(express.static(dist));
app.get(/^(?!\/api).*/, (req, res, next) => res.sendFile(path.join(dist, 'index.html'), (err) => err && next()));

app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
