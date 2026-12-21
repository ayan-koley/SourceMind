import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { authClient } from '@/lib/auth-client';

function getPasswordStrength(val: string) {
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-zinc-800', 'bg-red-500', 'bg-amber-500', 'bg-emerald-500', 'bg-emerald-400'];
  return { score, label: labels[score], color: colors[score] };
}

export function SignUpPage() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error('Enter your name, valid email, and a password (6+ chars).');
      return;
    }
    setLoading(true);

    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
    });
    if (error) {
      setLoading(false);
      toast.error(error.message ?? 'Failed to create account');
      return;
    }
    toast.success('Account created');
    setLoading(false);
    navigate('/notebooks');
  };

  return (
    <AppShell className="flex flex-col">
      <div className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Link to="/" className="focus:outline-none">
          <BrandLogo size={22} />
        </Link>
        <Button variant="ghost" size="sm" onClick={() => navigate('/sign-in')}>
          Sign in
        </Button>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-[380px] border-zinc-800/80 bg-zinc-900/40 p-6 sm:p-7">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              Create your account
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Start organizing sources into grounded notebooks.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="signup-name" className="text-xs font-medium text-zinc-300">
                Full name
              </Label>
              <Input
                id="signup-name"
                placeholder="Ayan Koley"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email" className="text-xs font-medium text-zinc-300">
                Email
              </Label>
              <Input
                id="signup-email"
                type="email"
                placeholder="ayan@sourcemind.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="border-zinc-800 bg-zinc-950 text-zinc-100 placeholder:text-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password" className="text-xs font-medium text-zinc-300">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Create a password"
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
              {password.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={cn(
                          'h-1 rounded-full transition-colors',
                          strength.score >= step ? strength.color : 'bg-zinc-800'
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-zinc-500">Strength: {strength.label}</p>
                </div>
              )}
            </div>

            

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FFC91F] text-[#20150c] hover:bg-[#e5b31b]"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create account
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-zinc-500">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('/sign-in')}
              className="font-medium text-zinc-200 underline-offset-4 hover:underline"
            >
              Sign in
            </button>
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
