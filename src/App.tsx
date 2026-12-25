/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { AuthModal } from './components/AuthModal';
import { StudentPortal } from './components/StudentPortal';
import { AdminDashboard } from './components/AdminDashboard';
import type { AppView } from './types';

function AppShell() {
  const { authReady, user, isAdmin } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [authOpen, setAuthOpen] = useState(false);

  const handleOpenPortal = (target: AppView) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    if (target === 'admin' && !isAdmin) {
      setView('student');
      return;
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHomeSection = (id: string) => {
    if (view !== 'home') {
      setView('home');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Loading Krishna Coaching Center...
          </p>
        </div>
      </div>
    );
  }

  if (view === 'admin' && user && isAdmin) {
    return (
      <AdminDashboard
        onGoHome={() => setView('home')}
        onPreviewStudent={() => setView('student')}
      />
    );
  }

  if (view === 'student' && user) {
    return (
      <StudentPortal
        onGoHome={() => setView('home')}
        onSwitchToAdmin={isAdmin ? () => setView('admin') : undefined}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar
        onNavigateHomeSection={handleNavigateHomeSection}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenPortal={handleOpenPortal}
      />
      <main className="flex-1">
        <HomePage
          onOpenAuth={() => setAuthOpen(true)}
          onOpenPortal={handleOpenPortal}
        />
      </main>
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={(targetView) => {
          setView(targetView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
