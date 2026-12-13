import type { Request, Response } from 'express';
import { createApp } from './server.js';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: Request, res: Response) {
  try {
    appPromise ??= createApp();
    const app = await appPromise;

    // Vercel's catch-all route can expose the remaining path without the /api prefix.
    // Normalize it so the original Express route declarations continue to match.
    const currentUrl = req.url || '/';
    if (currentUrl !== '/api' && !currentUrl.startsWith('/api/')) {
      req.url = `/api${currentUrl.startsWith('/') ? currentUrl : `/${currentUrl}`}`;
    }

    return app(req, res);
  } catch (error) {
    console.error('Medas API initialization failed:', error);
    return res.status(500).json({
      error: 'Backend initialization failed. Check MONGODB_URI, DB_NAME, JWT_SECRET and MongoDB Atlas Network Access.'
    });
  }
}
