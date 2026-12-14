import type { ErrorRequestHandler } from 'express';
import { env } from '../config/clients.js';

// Convert upload and unexpected request errors into consistent HTTP responses.
export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  // Report an oversized upload with the configured upload limit.
  if (error?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: `File exceeds ${env.MAX_UPLOAD_MB} MB limit.` });
    return;
  }

  // Report requests that contain too many files or use an unexpected field name.
  if (error?.code === 'LIMIT_FILE_COUNT' || error?.code === 'LIMIT_UNEXPECTED_FILE') {
    res.status(400).json({ error: 'Attach exactly one file using field "file".' });
    return;
  }

  // Log details for server-side diagnosis without exposing internal errors to the caller.
  console.error('Request failed:', error);
  // Return a generic response for errors that do not have a specific mapping above.
  res.status(500).json({ error: 'Internal server error.' });
};
