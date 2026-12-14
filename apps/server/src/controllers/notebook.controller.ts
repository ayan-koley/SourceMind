// Import Express request and response types for the controller function signatures.
import type { Request, Response } from 'express';
// Import the shared Prisma client for database queries.
import { prisma } from '../config/clients.js';
// Import the Zod schema that validates notebook creation requests.
import { notebookInputSchema } from '../schemas/index.js';

// Validate and create a notebook from the incoming HTTP request.
export async function createNotebook(req: Request, res: Response): Promise<void> {
  // Parse the request body and apply the notebook schema's defaults and constraints.
  const parsed = notebookInputSchema.safeParse(req.body);
  // Send a client error when the title is invalid or the body has the wrong shape.
  if (!parsed.success) {
    // Include Zod's field-level validation details to help the API caller fix the request.
    res.status(400).json({ error: 'Invalid notebook input.', details: parsed.error.flatten() });
    // Stop before inserting an invalid notebook into the database.
    return;
  }
  // Insert the validated notebook title; Prisma fills in the ID and timestamps.
  const notebook = await prisma.notebook.create({ data: { title: parsed.data.title } });
  // Return HTTP 201 with the newly created notebook data.
  res.status(201).json(notebook);
}

// List source records associated with the notebook ID in the request path.
export async function listNotebookSources(req: Request, res: Response): Promise<void> {
  // Read the route parameter that identifies the notebook.
  const notebookId = req.params.notebookId;
  // Reject a missing or repeated parameter value instead of passing it to Prisma.
  if (typeof notebookId !== 'string') { res.status(400).json({ error: 'Invalid notebook ID.' }); return; }
  // Check that the notebook exists while selecting only its ID.
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId }, select: { id: true } });
  // Return 404 when the requested notebook does not exist.
  if (!notebook) { res.status(404).json({ error: 'Notebook not found.' }); return; }
  // Fetch this notebook's sources, newest first, with only fields needed by the client.
  const sources = await prisma.source.findMany({
    // Restrict the query to sources whose notebook foreign key matches the requested notebook.
    where: { notebookId: notebook.id },
    // Return source type, progress state, title, URL, errors, chunk count, and timestamps.
    select: { id: true, type: true, status: true, title: true, url: true, error: true, chunkCount: true, createdAt: true, updatedAt: true },
    // Sort by creation time descending so the most recent source appears first.
    orderBy: { createdAt: 'desc' },
  });
  // Return the source list inside an object for a stable JSON response shape.
  res.json({ sources });
}
