import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { SourceItem } from '@/context/NotebookContext';

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSource: (source: SourceItem) => void;
}

export function AddSourceDialog({
  open,
  onOpenChange,
  onAddSource,
}: AddSourceDialogProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const paragraphs = content
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const newSource: SourceItem = {
      id: `src-${Date.now()}`,
      title: title.trim(),
      type: 'Note',
      enabled: true,
      passages: paragraphs.map((p, idx) => ({
        id: `p-${Date.now()}-${idx}`,
        section: `Section ${idx + 1}`,
        text: p,
      })),
    };

    onAddSource(newSource);
    setTitle('');
    setContent('');
    onOpenChange(false);
    toast.success(`Added "${newSource.title}"`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border border-zinc-800 bg-zinc-950 text-zinc-100 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-zinc-100">
            Add source to notebook
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Paste markdown, documentation, or research notes. Blank lines split text into citable passages.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="src-title" className="text-xs font-medium text-zinc-300">
              Source title
            </Label>
            <Input
              id="src-title"
              placeholder="e.g. Rate Limiter Architecture"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="src-content" className="text-xs font-medium text-zinc-300">
              Passage content
            </Label>
            <Textarea
              id="src-content"
              rows={6}
              placeholder="Paste source text here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[#FF385C] text-white hover:bg-[#e12e4f]"
            >
              Add source
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
