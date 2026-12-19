import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface NotebookSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function NotebookSearch({ value, onChange }: NotebookSearchProps) {
  return (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
      <Input
        placeholder="Search notebooks..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-zinc-800 bg-zinc-950 pl-8 text-zinc-100 placeholder:text-zinc-500"
      />
    </div>
  );
}
