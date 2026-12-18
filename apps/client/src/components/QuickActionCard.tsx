// src/components/QuickActionCard.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from './ui/card';

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: string;
}

export const QuickActionCard = React.forwardRef<HTMLDivElement, QuickActionCardProps>(
  ({ title, description, icon }, ref) => {
    return (
      <Card ref={ref} className={cn('rounded-lg border-card')}>
        <CardHeader>
          <svg className="h-6 w-6 mb-2 flex-shrink-0" viewBox="0 0 24 24">
            <use href={`/icons/${icon}.svg`} />
          </svg>
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    );
  }
);
QuickActionCard.displayName = 'QuickActionCard';