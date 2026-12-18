// src/components/ui/quick-action-card.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from './card';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: string;
}

const QuickActionCard = React.forwardRef<HTMLDivElement, QuickActionCardProps>(({ title, description, icon }, ref) => {
  return (
    <Card ref={ref} className={cn('rounded-lg border-card')}>
      <CardHeader>
        <svg className={cn('h-6 w-6 mb-2')}>
          <use href={`/icons/${icon}.svg`} />
        </svg>
        <h3 className={cn('text-sm font-medium text-card-foreground')}>{title}</h3>
      </CardHeader>
      <CardContent>
        <p className={cn('text-sm text-card-foreground')}>{description}</p>
      </CardContent>
    </Card>
  );
});
QuickActionCard.displayName = 'QuickActionCard';

export { QuickActionCard };