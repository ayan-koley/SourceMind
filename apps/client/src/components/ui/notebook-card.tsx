// src/components/ui/notebook-card.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from './card';

interface NotebookCardProps {
  title: string;
  created: string;
  sources: number;
  lastActive: string;
  className?: string;
}

const NotebookCard = React.forwardRef<HTMLDivElement, NotebookCardProps>(({ title, created, sources, lastActive, className }, ref) => {
  return (
    <Card ref={ref} className={cn('rounded-lg border-card', className)}>
      <CardHeader>
        <h3 className={cn('text-sm font-medium text-card-foreground')}>{title}</h3>
      </CardHeader>
      <CardContent>
        <p className={cn('text-xs text-card-foreground')}>
          Created: {new Date(created).toLocaleDateString()}
        </p>
        <p className={cn('text-xs text-card-foreground')}>
          {sources} sources • {new Date(lastActive).toLocaleDateString()}
        </p>
      </CardContent>
    </Card>
  );
});
NotebookCard.displayName = 'NotebookCard';

export { NotebookCard };