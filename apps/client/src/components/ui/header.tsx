// src/components/ui/header.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { IconButton } from './icon-button';

interface HeaderProps {
  title?: string;
  showMenu?: boolean;
}

const Header = React.forwardRef<HTMLDivElement, HeaderProps>(({ title = 'SourceMind', showMenu = false }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'flex items-center justify-between py-4 px-6 border-b border-input',
        'bg-background text-foreground'
      )}
    >
      <div className={cn('flex items-center space-x-6')}>
        <div className={cn('flex-1')}>
          <h1 className={cn('text-2xl font-medium', title)} />
        </div>
        {showMenu && (
          <div className={cn('flex items-center gap-4')}>
            <IconButton aria-label="Menu" variant="ghost" size="icon">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </IconButton>
          </div>
        )}
      </div>
    </div>
  );
});

Header.displayName = 'Header';

export { Header };