// src/components/Header.tsx
import * as React from 'react';
import { cn } from '@/lib/utils';
import { Sun, Moon } from 'lucide-react';

interface HeaderProps {
  onToggleDarkMode: () => void;
  isDarkMode: boolean;
}

export const Header = React.forwardRef<HTMLDivElement, HeaderProps>(
  ({ onToggleDarkMode, isDarkMode }, ref) => {
    return (
      <header
        ref={ref}
        className={cn(
          'flex items-center justify-between p-6 border-b border-input bg-background',
          'relative z-20'
        )}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold">
              SM
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-semibold text-foreground">SourceMind</h1>
              <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">BETA</span>
            </div>
          </div>
          <div className="ml-2">
            <p className="text-xl font-semibold text-foreground">Your research, in one place</p>
            <p className="text-sm text-muted-foreground">Pick up where your curiosity left off.</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Workspace</span>
            <span className="text-xs font-medium text-muted-foreground">/</span>
            <span className="text-xs font-medium text-foreground">Overview</span>
          </div>
          <div className="hidden sm:block">
            <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-input bg-background hover:bg-accent text-sm transition-colors" onClick={onToggleDarkMode} aria-label={isDarkMode ? 'Light mode' : 'Dark mode'}>
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>
    );
  }
);
Header.displayName = 'Header';
