import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { authClient } from '@/lib/auth-client';

const stars = Array.from({ length: 48 }, (_, index) => ({
  left: `${(index * 37.71) % 100}%`,
  top: `${(index * 23.43) % 100}%`,
  size: index % 5 === 0 ? 3 : 2,
  delay: `${-(index * 0.73) % 14}s`,
  duration: `${10 + (index % 7)}s`,
}));

export function HomePage() {
  const navigate = useNavigate();
  // const { user } = useAuth();
  const {data: user} = authClient.useSession();

  return (
    <AppShell>
      <Navbar variant="marketing" />

      <main className="relative isolate w-full px-4 py-16 sm:px-6 sm:py-24 lg:px-12">
        <div className="hero-stars" aria-hidden="true">
          {stars.map((star, index) => (
            <span key={index} style={{ left: star.left, top: star.top, width: star.size, height: star.size, animationDelay: star.delay, animationDuration: star.duration }} />
          ))}
        </div>
        <div className="relative mx-auto max-w-3xl text-center">
          <Badge className="mb-6 border border-[#1f6feb]/30 bg-[#FFC91F]/10 text-[#79c0ff]">
            Grounded AI Research Workspace
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-6xl leading-[1.08]">
            Think with your sources,{' '}
            <span className="text-zinc-400">not beyond them.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-zinc-400">
            Organize research notes, technical specs, and PDFs into focused notebooks. Ask
            questions and verify every claim with clickable inline citations.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b] cursor-pointer"
              onClick={() => navigate(user ? '/notebooks' : '/sign-up')}
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-zinc-800 bg-transparent text-zinc-100 hover:bg-zinc-900"
              onClick={() => navigate('/notebooks')}
            >
              Explore demo notebooks
            </Button>
          </div>
        </div>

        {/* 3-card minimal feature strip */}
        <div className="relative mt-20 grid gap-4 sm:grid-cols-3">
          <Card className="border-zinc-800/80 bg-zinc-900/40 p-6">
            <div className="mb-3 font-mono text-xs text-[#79c0ff]">01 / SOURCES</div>
            <h3 className="text-base font-medium text-zinc-100">Curated context</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Toggle individual documents on or off to control exactly what knowledge grounds each
              conversation.
            </p>
          </Card>

          <Card className="border-zinc-800/80 bg-zinc-900/40 p-6">
            <div className="mb-3 font-mono text-xs text-[#79c0ff]">02 / CITATIONS</div>
            <h3 className="text-base font-medium text-zinc-100">Verifiable answers</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Every response includes numbered citation pills that jump straight to the matching
              passage.
            </p>
          </Card>

          <Card className="border-zinc-800/80 bg-zinc-900/40 p-6">
            <div className="mb-3 font-mono text-xs text-[#79c0ff]">03 / WORKSPACE</div>
            <h3 className="text-base font-medium text-zinc-100">Three-pane clarity</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Read your sources, chat with them, and inspect highlighted excerpts side-by-side in
              one view.
            </p>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
