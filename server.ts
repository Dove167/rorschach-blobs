import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { transform } from 'esbuild';

const app = express();

// Paths
const ROOT = __dirname;
const VIEWS_DIR = path.join(ROOT, 'views');
const PUBLIC_DIR = path.join(ROOT, 'public');
const NODE_MODULES_DIR = path.join(ROOT, 'node_modules');

// View engine
app.set('views', VIEWS_DIR);
app.set('view engine', 'ejs');

// Static assets
app.use('/public', express.static(PUBLIC_DIR, { fallthrough: true }));

// Optimal dev: expose node_modules read-only for ESM imports (Pixi/Three)
app.use('/node_modules', express.static(NODE_MODULES_DIR, {
  immutable: true,
  maxAge: '7d',
  fallthrough: true,
}));

/**
 * Simple ping for debugging
 */
app.get('/ping', (_req: Request, res: Response) => res.type('text/plain').send('pong'));

// Routes
app.get('/', (_req: Request, res: Response) => {
  res.render('index', {
    title: 'Blob Art • TS + Express + EJS + CSS',
  });
});

// Health
app.get('/health', (_req: Request, res: Response) => res.json({ ok: true }));

// Start
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () => {
  console.log(`Server running http://localhost:${PORT}`);
  console.log(`Static assets from ${PUBLIC_DIR}`);
  console.log(`Serving ESM libs from /node_modules for dev imports`);
});