import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-5 font-label text-label-lg whitespace-nowrap transition-colors duration-state-change ${
      isActive
        ? 'text-royal-indigo border-b-2 border-royal-indigo'
        : 'text-slate-muted hover:text-obsidian-ink'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-warm-alabaster/85 backdrop-blur-md border-b border-slate-border">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-page-margin min-h-[64px] flex flex-wrap items-center justify-between gap-gutter-md">
        {/* Left: Brand */}
        <NavLink
          to="/"
          className="flex items-center gap-gutter-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-indigo rounded"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-royal-indigo text-on-royal-indigo">
            <Ticket className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="flex items-baseline gap-gutter-sm">
            <span className="font-headline text-headline-sm text-obsidian-ink tracking-tight">
              STAGEPASS
            </span>
            <span className="font-mono text-mono-sm text-slate-muted uppercase hidden sm:inline">
              Box Office
            </span>
          </div>
        </NavLink>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="flex items-center gap-gutter-lg sm:gap-gutter-xl">
          <NavLink to="/" end className={navLinkClass}>
            Upcoming Events
          </NavLink>
          <NavLink to="/my-bookings" className={navLinkClass}>
            My Bookings
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        {/* Right: User Pill + Logout */}
        <div className="flex items-center gap-gutter-md shrink-0">
          {user && (
            <div className="hidden md:inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-light-surface-card border border-slate-border">
              <span className="w-2 h-2 rounded-full bg-emerald-available" aria-hidden="true" />
              <span className="font-label text-label-md text-obsidian-ink">{user.name}</span>
              <span className="text-slate-border" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-mono-sm text-slate-muted">{user.role}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-card text-obsidian-ink border border-slate-border font-label text-label-md hover:bg-light-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-indigo transition-colors duration-state-change"
          >
            <LogOut className="w-4 h-4 text-slate-muted" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};
