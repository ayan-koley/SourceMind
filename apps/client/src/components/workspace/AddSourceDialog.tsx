import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FileText, Globe, Video, AlignLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import type { SourceItem } from '@/context/NotebookContext';

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSource: (source: SourceItem) => void | Promise<void>;
}

type SourceKind = 'document' | 'web' | 'youtube' | 'text';

const resourceTypes = {
  document: { label: 'PDF or text document', Icon: FileText },
  web: { label: 'Web URL', Icon: Globe },
  youtube: { label: 'YouTube video', Icon: Video },
  text: { label: 'Raw text', Icon: AlignLeft },
};

export function AddSourceDialog({ open, onOpenChange, onAddSource }: AddSourceDialogProps) {
  const [kind, setKind] = useState<SourceKind>('document');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const SelectedIcon = resourceTypes[kind].Icon;

  const reset = () => {
    setKind('document');
    setTitle('');
    setContent('');
    setUrl('');
    setFile(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (kind === 'text' && (!title.trim() || !content.trim())) return;
    if (kind === 'document' && !file) return;
    if ((kind === 'web' || kind === 'youtube') && !url.trim()) return;

    if (kind === 'youtube') {
      let host = '';
      try { host = new URL(url).hostname.toLowerCase(); } catch { /* invalid URL */ }
      if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(host)) {
        toast.error('Enter a YouTube URL');
        return;
      }
    }

    let text = kind === 'text' ? content.trim() : '';
    if (kind === 'document' && file && /\.(txt|md|markdown)$/i.test(file.name)) {
      try {
        text = await file.text();
      } catch {
        toast.error('Could not read the file');
        return;
      }
    }
    const id = Date.now();
    const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const source: SourceItem = {
      id: `src-${id}`,
      title: title.trim() || (kind === 'document' ? file?.name : url.trim()) || 'Untitled resource',
      type: kind === 'document' ? (/\.pdf$/i.test(file?.name ?? '') ? 'PDF' : 'Markdown') : kind === 'text' ? 'Note' : kind === 'youtube' ? 'YouTube' : 'URL',
      enabled: true,
      status: text ? 'ready' : 'processing',
      ...(kind === 'document' ? { sourceFile: file! } : {}),
      ...(kind === 'web' || kind === 'youtube' ? { sourceUrl: url.trim() } : {}),
      passages: paragraphs.map((p, idx) => ({
        id: `p-${id}-${idx}`,
        section: `Section ${idx + 1}`,
        text: p,
      })),
    };
    setSubmitting(true);
    try {
      await onAddSource(source);
      reset();
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add resource');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) reset(); onOpenChange(next); }}>
      <DialogContent className="border border-zinc-800 bg-zinc-950 text-zinc-100 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add resource to notebook</DialogTitle>
          <DialogDescription className="text-zinc-400">Choose a resource type to add.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Resource type</Label>
            <Select value={kind} onValueChange={(value) => setKind(value as SourceKind)}>
              <SelectTrigger className="w-full">
                <SelectValue><SelectedIcon className="size-4 shrink-0 text-zinc-400" /> {resourceTypes[kind].label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="document"><FileText className="size-4 text-zinc-400" /> PDF or text document</SelectItem>
                <SelectItem value="web"><Globe className="size-4 text-zinc-400" /> Web URL</SelectItem>
                <SelectItem value="youtube"><Video className="size-4 text-zinc-400" /> YouTube video</SelectItem>
                <SelectItem value="text"><AlignLeft className="size-4 text-zinc-400" /> Raw text</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {kind === 'document' && (
            <div className="space-y-1.5">
              <Label htmlFor="resource-file">Upload document</Label>
              <Input id="resource-file" type="file" accept=".pdf,.txt" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
          )}
          {(kind === 'web' || kind === 'youtube') && (
            <div className="space-y-1.5">
              <Label htmlFor="resource-url">{kind === 'youtube' ? 'YouTube video URL' : 'Web URL'}</Label>
              <Input id="resource-url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder={kind === 'youtube' ? 'https://youtube.com/watch?v=...' : 'https://example.com/article'} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="resource-title">{kind === 'text' ? 'Title (required)' : 'Title (optional)'}</Label>
            <Input id="resource-title" value={title} required={kind === 'text'} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" />
          </div>
          {kind === 'text' && (
            <div className="space-y-1.5">
              <Label htmlFor="resource-text">Text</Label>
              <Textarea id="resource-text" rows={6} required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste your text here..." />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => { reset(); onOpenChange(false); }}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Adding…' : 'Add resource'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
