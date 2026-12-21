import { useLocation, useNavigate } from 'react-router';
import { ArrowLeft, Home, Terminal } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <AppShell className="flex flex-col">
      <header className="flex h-14 items-center justify-between border-b border-zinc-900 px-4 sm:px-6">
        <button type="button" onClick={() => navigate('/')} className="focus:outline-none">
          <BrandLogo size={22} />
        </button>
        <Button variant="ghost" size="sm" onClick={() => navigate('/notebooks')}>
          Notebooks
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-[11px] text-zinc-400">
            <Terminal className="h-3 w-3 text-[#1f6feb]" />
            <span>404 · Route not found</span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl">
            Page not found
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
            The requested path{' '}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-200">
              {location.pathname}
            </code>{' '}
            could not be resolved in this workspace.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
              onClick={() => navigate('/notebooks')}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to notebooks
            </Button>
            <Button
              variant="outline"
              className="border-zinc-800 bg-transparent text-zinc-100 hover:bg-zinc-900"
              onClick={() => navigate('/')}
            >
              <Home className="h-4 w-4" />
              Home
            </Button>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
