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

interface CreateNotebookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (data: { title: string; description: string; category: string }) => void;
}

export function CreateNotebookDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateNotebookDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Research');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({
      title: title.trim(),
      description: description.trim() || 'Grounded notebook workspace.',
      category: category.trim() || 'Research',
    });
    setTitle('');
    setDescription('');
    onOpenChange(false);
    toast.success('Notebook created');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border border-zinc-800 bg-zinc-950 text-zinc-100 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-zinc-100">
            Create new notebook
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Give your workspace a name. You can add sources right after.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="nb-title" className="text-xs font-medium text-zinc-300">
              Notebook title
            </Label>
            <Input
              id="nb-title"
              placeholder="e.g. Distributed Consensus Notes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nb-cat" className="text-xs font-medium text-zinc-300">
              Category tag
            </Label>
            <Input
              id="nb-cat"
              placeholder="Systems, Engineering, Research..."
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nb-desc" className="text-xs font-medium text-zinc-300">
              Description (optional)
            </Label>
            <Textarea
              id="nb-desc"
              rows={3}
              placeholder="What sources will you collect in this notebook?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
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
              className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
            >
              Create notebook
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
