import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { LogOut, Plus, CircleHelp } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button, buttonVariants } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { authClient } from '@/lib/auth-client';

interface NavbarProps {
  variant?: 'marketing' | 'app';
  onCreateNotebookClick?: () => void;
}

function TutorialButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <CircleHelp className="size-4" /> How to use
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>How to use SourceMind</DialogTitle>
            <DialogDescription>Watch the video guide.</DialogDescription>
          </DialogHeader>
          {open && <div className="aspect-video overflow-hidden rounded-lg">
            <iframe
              className="h-full w-full"
              src="https://www.youtube-nocookie.com/embed/Sl8QQGCgY80"
              title="How to use SourceMind"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>}
        </DialogContent>
      </Dialog>
    </>
  );
}

function GitHubButton() {
  return (
    <a
      href="https://github.com/ayan-koley"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Ayan Koley on GitHub (opens in a new tab)"
      className={buttonVariants({ variant: 'outline', size: 'sm', className: 'gap-1.5 border-zinc-700 text-zinc-100' })}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.07c-3.1.67-3.75-1.32-3.75-1.32-.51-1.29-1.24-1.64-1.24-1.64-1.01-.69.08-.67.08-.67 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.21 1.14-2.99-.11-.28-.49-1.42.11-2.95 0 0 .93-.3 3.05 1.14a10.6 10.6 0 0 1 5.56 0c2.12-1.44 3.05-1.14 3.05-1.14.6 1.53.22 2.67.11 2.95.71.78 1.14 1.77 1.14 2.99 0 4.29-2.62 5.24-5.11 5.52.4.35.76 1.03.76 2.08V22c0 .29.2.63.77.52A11.1 11.1 0 0 0 12 .9Z" />
      </svg>
      GitHub
    </a>
  );
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? '?').slice(0, 2).toUpperCase();
}

export function Navbar({ variant = 'app', onCreateNotebookClick }: NavbarProps) {
  const { signOut } = useAuth();
  const {data: session } = authClient.useSession();
  const navigate = useNavigate();
  
  const user = session ? session.user : null;
  if (variant === 'marketing') {
    return (
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="focus:outline-none">
            <BrandLogo size={22} />
          </Link>
          <div className="flex items-center gap-2">
            <TutorialButton />
            <GitHubButton />
            {user ? (
              <Button size="sm" onClick={() => navigate('/notebooks')} className={'cursor-pointer'}>
                Open notebooks
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/sign-in')}>
                  Sign in
                </Button>
                <Button
                  size="sm"
                  className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
                  onClick={() => navigate('/sign-up')}
                >
                  Get started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-900 bg-zinc-950/90 backdrop-blur-md">
      <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center gap-6">
          <Link to="/" className="inline-flex h-8 items-center rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <BrandLogo size={22} />
          </Link>
          <nav className="hidden h-full items-center sm:flex">
            <Link to="/notebooks" className="inline-flex h-8 items-center rounded-md px-2.5 text-sm font-medium leading-none text-zinc-100 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-ring">
              Notebooks
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          <TutorialButton />
          <GitHubButton />
          {onCreateNotebookClick && (
            <Button
              size="sm"
              className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
              onClick={onCreateNotebookClick}
            >
              <Plus className="h-3.5 w-3.5" />
              New notebook
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
              <Avatar>
                <AvatarFallback className="bg-[#30A14E] text-xs font-semibold text-white">
                  {getInitials(user?.name ?? '')}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                signOut();
                navigate('/sign-in');
              }}>
                <LogOut className="h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
