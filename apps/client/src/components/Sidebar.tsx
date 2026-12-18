// src/components/Sidebar.tsx
import * as React from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { BookOpen, Clock, Star, Users, Plus, UserCircle, ArrowRight } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navItems = [
  { name: 'All notebooks', icon: BookOpen, to: '/', exact: true },
  { name: 'Recent', icon: Clock, to: '/recent' },
  { name: 'Favorites', icon: Star, to: '/favorites' },
  { name: 'Shared with me', icon: Users, to: '/shared' },
];

const libraryItems = [
  { name: 'Add source', icon: Plus, to: '/add-source' },
  { name: 'Settings', icon: UserCircle, to: '/settings' },
];

export const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  ({ isOpen, onClose }, ref) => {
    return (
      <aside
        ref={ref}
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 bg-background border-r border-input flex flex-col transition-transform duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        style={{ display: isOpen ? 'block' : 'none' }}
      >
        <div className="flex flex-col h-full overflow-y-auto">
          <div className="flex items-center justify-between p-6 border-b border-input">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                SM
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">SourceMind</span>
                <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">BETA</span>
              </div>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              aria-label="Close sidebar"
              className={cn('w-8 h-8')}
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
          </div>

          <div className="p-4 space-y-2 border-b border-input">
            <div className="px-4 py-2 flex items-center gap-3">
              <Button
                size="sm"
                variant="default"
                className="flex-1 flex items-center gap-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New notebook
              </Button>
            </div>
          </div>

          <nav className="p-4 flex-1 overflow-y-auto">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4 px-4">
              Workspace
            </div>
            <div className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm transition-colors',
                    'text-foreground hover:bg-accent'
                  )}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.name}
                  <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground opacity-40" aria-hidden="true" />
                </Link>
              ))}
            </div>

            <div className="mt-6 mb-4 px-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Your Library
              </div>
              <div className="space-y-1">
                {libraryItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.to}
                    className={cn(
                      'flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-sm transition-colors',
                      'text-foreground hover:bg-accent'
                    )}
                  >
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
          </nav>
        </div>

        <div className="border-t border-input p-4">
          <div className="flex items-center gap-4">
            <Avatar className="size-10">
              <AvatarFallback>AK</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <p className="text-sm font-medium text-foreground">Ayan Koley</p>
              <p className="text-xs text-muted-foreground">Free plan</p>
            </div>
            <Button size="sm" variant="outline" className="ml-auto">
              Upgrade
            </Button>
          </div>
        </div>
      </aside>
    );
  }
);
Sidebar.displayName = 'Sidebar';
