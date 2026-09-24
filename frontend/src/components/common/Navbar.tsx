import React from 'react';
import { UserRole, User } from '../../types';
import { PersonaSwitcher } from './PersonaSwitcher';
import { ThemeToggle } from './ThemeToggle';
import {
  ShieldCheck, Shield, FileText, Search, Users, Activity,
  HeartHandshake, LogOut, LayoutDashboard, Lock, LogIn, ChevronRight, Sliders
} from 'lucide-react';

interface NavbarProps {
  currentRole: UserRole;
  currentUser: User | null;
  activeView: string;
  onNavigate: (view: string) => void;
  onSelectRole: (role: UserRole, email?: string, password?: string) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  currentUser,
  activeView,
  onNavigate,
  onSelectRole,
  onLogout,
}) => {
  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-pro-border bg-[var(--bg-nav)]/95 backdrop-blur-lg shadow-pro-sm transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <div
            onClick={() => onNavigate(isStaffLoggedIn ? (currentRole === 'Admin' ? 'analytics' : 'cases') : 'report')}
            className="flex items-center gap-3 cursor-pointer group shrink-0 btn-tactile"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-bold shadow-glow-sky border border-sky-400/40">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-display font-extrabold text-base tracking-tight text-[var(--text-primary)] group-hover:text-sky-500 transition-colors">
                  BraveSpace
                </span>
                <span className="font-display font-extrabold text-base text-sky-500">
                  AI
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)] font-semibold tracking-wide flex items-center gap-1.5 mt-0.5">
                <span className="text-[var(--text-primary)] font-bold">University of Cebu</span>
                <span>•</span>
                <span className="text-emerald-500 font-bold">
                  {isStaffLoggedIn ? 'Guidance & Admin' : 'Anonymous Intake'}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links based on Login State */}
          <nav className="hidden md:flex items-center gap-1.5 bg-pro-card p-1 rounded-xl border border-pro-border">
            {!isStaffLoggedIn ? (
              /* Public Student Links */
              <>
                <button
                  onClick={() => onNavigate('report')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'report'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Shield className="w-4 h-4" /> Submit Incident Intake
                </button>

                <button
                  onClick={() => onNavigate('tracker')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'tracker'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Search className="w-4 h-4" /> Track Case Token
                </button>

                <button
                  onClick={() => onNavigate('hotlines')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'hotlines'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <HeartHandshake className="w-4 h-4" /> Emergency Hotlines
                </button>
              </>
            ) : currentRole === 'Counselor' ? (
              /* Authenticated Counselor Links */
              <>
                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'cases'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" /> Case Priority Queue
                </button>

                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'analytics'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Activity className="w-4 h-4" /> Department Analytics
                </button>
              </>
            ) : (
              /* Authenticated Admin Links */
              <>
                <button
                  onClick={() => onNavigate('analytics')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'analytics'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" /> Executive Analytics
                </button>

                <button
                  onClick={() => onNavigate('cases')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'cases'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Shield className="w-4 h-4" /> All Campus Cases
                </button>

                <button
                  onClick={() => onNavigate('staff')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'staff'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Users className="w-4 h-4" /> Staff Management
                </button>

                <button
                  onClick={() => onNavigate('audit')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'audit'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Activity className="w-4 h-4" /> Security Audit
                </button>

                <button
                  onClick={() => onNavigate('settings')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 btn-tactile ${
                    activeView === 'settings'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-pro-surface'
                  }`}
                >
                  <Sliders className="w-4 h-4" /> System Settings
                </button>
              </>
            )}
          </nav>

          {/* Right Action: Theme Toggle + Staff Login Button vs Authenticated Profile */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {!isStaffLoggedIn ? (
              <button
                onClick={() => onNavigate('staff-login')}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-pro-sm btn-tactile ${
                  activeView === 'staff-login'
                    ? 'bg-sky-600 text-white shadow-glow-sky'
                    : 'bg-pro-surface hover:bg-pro-surfaceHover border border-pro-border text-[var(--text-primary)] hover:border-sky-400'
                }`}
              >
                <LogIn className="w-4 h-4 text-sky-500" />
                <span className="hidden sm:inline">Staff & Counselor Login</span>
                <span className="sm:hidden">Login</span>
              </button>
            ) : (
              <>
                <PersonaSwitcher
                  currentRole={currentRole}
                  currentUser={currentUser}
                  onSelectRole={onSelectRole}
                />

                <button
                  onClick={onLogout}
                  className="px-3 py-1.5 rounded-lg bg-pro-surface hover:bg-rose-500 hover:text-white text-[var(--text-secondary)] border border-pro-border hover:border-rose-500 text-xs font-bold transition-all flex items-center gap-1.5 btn-tactile"
                  title="Sign out to Public Student Sanctuary"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Secondary Navigation */}
      <div className="md:hidden flex items-center justify-around py-2.5 border-t border-pro-border bg-pro-card text-xs font-bold">
        {!isStaffLoggedIn ? (
          <>
            <button
              onClick={() => onNavigate('report')}
              className={`flex flex-col items-center gap-1 btn-tactile ${activeView === 'report' ? 'text-sky-500 font-extrabold' : 'text-[var(--text-muted)]'}`}
            >
              <Shield className="w-4 h-4" /> Report
            </button>
            <button
              onClick={() => onNavigate('tracker')}
              className={`flex flex-col items-center gap-1 btn-tactile ${activeView === 'tracker' ? 'text-sky-500 font-extrabold' : 'text-[var(--text-muted)]'}`}
            >
              <Search className="w-4 h-4" /> Track
            </button>
            <button
              onClick={() => onNavigate('hotlines')}
              className={`flex flex-col items-center gap-1 btn-tactile ${activeView === 'hotlines' ? 'text-sky-500 font-extrabold' : 'text-[var(--text-muted)]'}`}
            >
              <HeartHandshake className="w-4 h-4" /> Hotlines
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onNavigate('cases')}
              className={`flex flex-col items-center gap-1 btn-tactile ${activeView === 'cases' ? 'text-sky-500 font-extrabold' : 'text-[var(--text-muted)]'}`}
            >
              <LayoutDashboard className="w-4 h-4" /> Cases
            </button>
            <button
              onClick={() => onNavigate('analytics')}
              className={`flex flex-col items-center gap-1 btn-tactile ${activeView === 'analytics' ? 'text-sky-500 font-extrabold' : 'text-[var(--text-muted)]'}`}
            >
              <Activity className="w-4 h-4" /> Analytics
            </button>
          </>
        )}
      </div>
    </header>
  );
};
