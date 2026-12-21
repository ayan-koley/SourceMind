import { Link, useNavigate } from 'react-router';
import { LogOut, Plus } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { authClient } from '@/lib/auth-client';

interface NavbarProps {
  variant?: 'marketing' | 'app';
  onCreateNotebookClick?: () => void;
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
            {user ? (
              <Button size="sm" onClick={() => navigate('/notebooks')}>
                Open notebooks
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate('/sign-in')}>
                  Sign in
                </Button>
                <Button
                  size="sm"
                  className="bg-[#FF385C] text-white hover:bg-[#e12e4f]"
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
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="focus:outline-none">
            <BrandLogo size={22} />
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            <Button variant="ghost" size="sm" className="text-zinc-100" onClick={() => navigate('/notebooks')}>
              Notebooks
            </Button>
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          {user && (
            <span className="hidden text-xs text-zinc-400 sm:inline">{user.name}</span>
          )}
          {onCreateNotebookClick && (
            <Button
              size="sm"
              className="bg-[#FF385C] text-white hover:bg-[#e12e4f]"
              onClick={onCreateNotebookClick}
            >
              <Plus className="h-3.5 w-3.5" />
              New notebook
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            title="Sign out"
            onClick={() => {
              signOut();
              navigate('/sign-in');
            }}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
