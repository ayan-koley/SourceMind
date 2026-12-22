import type { Request, Response } from "express";
import { prisma } from "../config/clients.js";
import { notebookInputSchema } from "../schemas/index.js";

// TODO: Wrapup into try catch blocks
export async function createNotebook(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = notebookInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({
        error: "Invalid notebook input.",
        details: parsed.error.flatten(),
      });
    return;
  }

  if (!req.user?.id) {
    res.status(401).json({ error: "Unauthorized: User ID is missing." });
    return;
  }

  const notebook = await prisma.notebook.create({
    data: {
      userId: req.user.id,
      title: parsed.data.title,
    },
  });
  res.status(201).json(notebook);
}

export async function listNotebookSources(
  req: Request,
  res: Response,
): Promise<void> {
  const notebookId = req.params.notebookId;
  if (typeof notebookId !== "string") {
    res.status(400).json({ error: "Invalid notebook ID." });
    return;
  }

  if (!req.user?.id) {
    res.status(401).json({ error: "Unauthorized: User ID is missing." });
    return;
  }

  const notebook = await prisma.notebook.findUnique({
    where: {
      id: notebookId,
      userId: req.user.id
    },
    select: { id: true },
  });

  if (!notebook) {
    res.status(404).json({ error: "Notebook not found." });
    return;
  }
  
  const sources = await prisma.source.findMany({
    where: { notebookId: notebook.id },
    select: {
      id: true,
      type: true,
      status: true,
      title: true,
      url: true,
      error: true,
      chunkCount: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ sources });
}

export async function listNotebooks(req: Request, res: Response): Promise<void> {
  if (!req.user?.id) {
    res.status(401).json({ error: "Unauthorized: User ID is missing." });
    return;
  }

  const notebooks = await prisma.notebook.findMany({
    where: { userId: req.user.id },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ notebooks });
}
