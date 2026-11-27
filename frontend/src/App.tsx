import React, { useState, useEffect } from 'react';
import { api, getStoredUser, clearStoredToken } from './api/client';
import { UserRole, User } from './types';
import { Navbar } from './components/common/Navbar';
import { StaffLoginPage } from './components/auth/StaffLoginPage';
import { ReportWizard } from './components/student/ReportWizard';
import { TokenTracker } from './components/student/TokenTracker';
import { EmergencyResources } from './components/student/EmergencyResources';
import { CaseQueue } from './components/counselor/CaseQueue';
import { AnalyticsDashboard } from './components/admin/AnalyticsDashboard';
import { StaffManagement } from './components/admin/StaffManagement';
import { AuditLogViewer } from './components/admin/AuditLogViewer';
import { SystemSettings } from './components/admin/SystemSettings';
import { ShieldCheck, Lock, LogIn } from 'lucide-react';

export function App() {
  const [currentRole, setCurrentRole] = useState<UserRole>('Student');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<string>('report');
  const [trackerToken, setTrackerToken] = useState<string>('');

  useEffect(() => {
    const savedUser = getStoredUser();
    if (savedUser) {
      setCurrentUser(savedUser);
      setCurrentRole(savedUser.role as UserRole);
      setActiveView(savedUser.role === 'Admin' ? 'analytics' : 'cases');
    }
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentRole(user.role as UserRole);
    setActiveView(user.role === 'Admin' ? 'analytics' : 'cases');
  };

  const handleSelectRole = async (role: UserRole, email?: string, password?: string) => {
    if (role === 'Student') {
      clearStoredToken();
      setCurrentUser(null);
      setCurrentRole('Student');
      setActiveView('report');
      return;
    }

    if (email && password) {
      try {
        const res = await api.login(email, password);
        setCurrentUser(res.user);
        setCurrentRole(role);
        setActiveView(role === 'Admin' ? 'analytics' : 'cases');
      } catch (err: any) {
        alert(err.message || 'Login failed for persona.');
      }
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setCurrentUser(null);
    setCurrentRole('Student');
    setActiveView('report');
  };

  const handleReportSubmitted = (token: string) => {
    setTrackerToken(token);
  };

  const handleNavigateToTracker = (token?: string) => {
    if (token) setTrackerToken(token);
    setActiveView('tracker');
  };

  const isStaffLoggedIn = currentUser !== null && currentRole !== 'Student';

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-secondary)] flex flex-col font-sans transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar
        currentRole={currentRole}
        currentUser={currentUser}
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onSelectRole={handleSelectRole}
        onLogout={handleLogout}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-fade-in">
        {/* PUBLIC STUDENT & LOGIN VIEWS (When NOT authenticated) */}
        {!isStaffLoggedIn && (
          <>
            {activeView === 'report' && (
              <ReportWizard
                onReportSubmitted={handleReportSubmitted}
                onNavigateToTracker={handleNavigateToTracker}
              />
            )}

            {activeView === 'tracker' && (
              <TokenTracker
                initialToken={trackerToken}
                onNavigateToReport={() => setActiveView('report')}
              />
            )}

            {activeView === 'hotlines' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <EmergencyResources />
              </div>
            )}

            {activeView === 'staff-login' && (
              <StaffLoginPage
                onLoginSuccess={handleLoginSuccess}
                onNavigateToStudentPortal={() => setActiveView('report')}
              />
            )}
          </>
        )}

        {/* PROTECTED COUNSELOR WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Counselor' && (
          <>
            {activeView === 'cases' && (
              <CaseQueue
                key={`${currentUser?.user_id}-${currentUser?.department}`}
                currentUser={currentUser}
                initialDepartment={currentUser?.department}
              />
            )}

            {activeView === 'analytics' && (
              <AnalyticsDashboard key={`counselor-analytics-${currentUser?.user_id}`} />
            )}
          </>
        )}

        {/* PROTECTED ADMIN WORKSPACE */}
        {isStaffLoggedIn && currentRole === 'Admin' && (
          <>
            {activeView === 'analytics' && (
              <AnalyticsDashboard key={`admin-analytics-${currentUser?.user_id}`} />
            )}

            {activeView === 'cases' && (
              <CaseQueue
                key={`admin-cases-${currentUser?.user_id}`}
                currentUser={currentUser}
                initialDepartment="All"
              />
            )}

            {activeView === 'staff' && (
              <StaffManagement />
            )}

            {activeView === 'audit' && (
              <AuditLogViewer />
            )}

            {activeView === 'settings' && (
              <SystemSettings />
            )}
          </>
        )}
      </main>

      {/* Institutional Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 py-6 px-4 text-xs text-slate-500 mt-auto transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-sky-600 text-white flex items-center justify-center font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-white text-xs">
                BraveSpace AI • University of Cebu
              </div>
              <div className="text-[11px] text-slate-400">
                Safe Spaces & Restorative Justice Management System
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-slate-400">
            <span>DepEd Order No. 40, s. 2012</span>
            <span>•</span>
            <span>Anti-Bullying Act (RA 10627)</span>
            <span>•</span>
            <span>Safe Spaces Act (RA 11313)</span>
            <span>•</span>
            <span>Data Privacy Act (RA 10173)</span>
          </div>

          <div className="text-[11px] text-slate-400 font-mono">
            © 2026 University of Cebu
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;