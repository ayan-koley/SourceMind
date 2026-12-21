import React from 'react';
import { cn } from '@/lib/utils';

interface AppShellProps {
  children: React.ReactNode;
  className?: string;
}

export function AppShell({ children, className }: AppShellProps) {
  return (
    <div
      className={cn(
        'min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-[#FFC91F]/30 selection:text-zinc-50',
        className
      )}
    >
      {children}
    </div>
  );
}
