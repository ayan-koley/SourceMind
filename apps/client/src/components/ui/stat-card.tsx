// src/components/ui/stat-card.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader } from './card';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  className?: string;
}

const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(({ title, value, subtitle, className }, ref) => {
  return (
    <Card ref={ref} className={cn('text-center', className)}>
      <CardHeader>
        <h3 className={cn('text-sm font-medium text-card-foreground')}>{title}</h3>
      </CardHeader>
      <CardContent>
        <p className={cn('text-2xl font-bold text-card-foreground')}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        {subtitle && (
          <p className={cn('text-sm text-card-foreground')}>{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
});
StatCard.displayName = 'StatCard';

export { StatCard };