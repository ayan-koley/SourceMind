import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { authClient } from '@/lib/auth-client';

export function SignInPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('ayan@sourcemind.ai');
  const [password, setPassword] = useState('password');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter both email and password.');
      return;
    }
    setLoading(true);
    const { error } = await authClient.signIn.email({
      email: email.trim(),
      password: password.trim(),
    })
    if(error) {
      setLoading(false);
      toast.error(error.message ?? 'Failed to sign in');
      return;
    }
    toast.success('Sign in successful');
    setLoading(false);
    navigate('/notebooks');
  };

  return (
    <AppShell className="flex flex-col">
      <div className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Link to="/" className="focus:outline-none">
          <BrandLogo size={22} />
        </Link>
        <Button variant="ghost" size="sm" onClick={() => navigate('/sign-up')}>
          Create account
        </Button>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-[380px] border-zinc-800/80 bg-zinc-900/40 p-6 sm:p-7">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              Sign in to sourcemind
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Enter your credentials to access your notebooks.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="signin-email" className="text-xs font-medium text-zinc-300">
                Email
              </Label>
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="signin-password" className="text-xs font-medium text-zinc-300">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => toast('Demo mode: any password works.')}
                  className="text-[11px] text-zinc-500 hover:text-zinc-300"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Input
                  id="signin-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="border-zinc-800 bg-zinc-950 pr-9 text-zinc-100 placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign in
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-zinc-500">
            New to sourcemind?{' '}
            <button
              type="button"
              onClick={() => navigate('/sign-up')}
              className="font-medium text-zinc-200 underline-offset-4 hover:underline"
            >
              Sign up
            </button>
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
