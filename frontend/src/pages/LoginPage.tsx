import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, LogIn, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-section">
      <div className="w-full max-w-md bg-light-surface-card border border-slate-border rounded-md box-office-card overflow-hidden">
        {/* Top Ticket Stub Header */}
        <div className="p-gutter-xl pb-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-sm mb-gutter-lg">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-royal-indigo text-on-royal-indigo">
                <Ticket className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <span className="font-headline text-headline-sm text-obsidian-ink block leading-none">
                  STAGEPASS
                </span>
                <span className="font-mono text-mono-sm text-slate-muted uppercase">
                  Box Office Access
                </span>
              </div>
            </div>
            <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-royal-indigo-tint text-royal-indigo border border-royal-indigo-container font-mono text-mono-sm">
              SIGN IN
            </span>
          </div>

          <h1 className="font-display text-headline-lg text-obsidian-ink">Welcome Back</h1>
          <p className="font-body text-body-md text-slate-muted mt-gutter-xs">
            Sign in to browse upcoming events, reserve seats, and manage your passes.
          </p>
        </div>

        {/* Perforation Divider */}
        <div className="relative flex items-center">
          <div className="w-3.5 h-3.5 -ml-[7px] rounded-full bg-warm-alabaster border-r border-t border-b border-slate-border shrink-0" />
          <div className="w-full border-t border-dashed border-slate-border" />
          <div className="w-3.5 h-3.5 -mr-[7px] rounded-full bg-warm-alabaster border-l border-t border-b border-slate-border shrink-0" />
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-gutter-xl pt-gutter-lg flex flex-col gap-gutter-lg">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-gutter-sm p-gutter-md rounded bg-crimson-tint border border-crimson-container text-crimson-soldout font-body text-body-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-obsidian-ink">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-obsidian-ink">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded bg-light-surface-card border border-slate-border px-gutter-md py-gutter-sm font-body text-body-md text-obsidian-ink placeholder:text-slate-muted focus:border-royal-indigo focus:ring-1 focus:ring-royal-indigo focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded bg-royal-indigo text-on-royal-indigo font-label text-label-lg hover:opacity-95 disabled:opacity-60 transition-opacity duration-state-change"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>

          {/* Quick Demo Credentials */}
          <div className="rounded bg-light-surface-subtle border border-slate-border p-gutter-md">
            <p className="font-mono text-mono-sm text-slate-muted uppercase mb-gutter-sm">
              Demo Box-Office Accounts
            </p>
            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={() => fillDemo('user@etbs.com', 'User@123')}
                className="px-gutter-md py-gutter-xs rounded bg-light-surface-card border border-slate-border font-mono text-mono-sm text-obsidian-ink hover:border-royal-indigo transition-colors"
              >
                Use Demo User
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@etbs.com', 'Admin@123')}
                className="px-gutter-md py-gutter-xs rounded bg-light-surface-card border border-slate-border font-mono text-mono-sm text-royal-indigo hover:border-royal-indigo transition-colors"
              >
                Use Demo Admin
              </button>
            </div>
          </div>

          <p className="text-center font-body text-body-sm text-slate-muted">
            New to STAGEPASS?{' '}
            <Link to="/register" className="font-label text-royal-indigo hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
