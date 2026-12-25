import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { INSTITUTE } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface NavbarProps {
  onNavigateHomeSection: (id: string) => void;
  onOpenAuth: () => void;
  onOpenPortal: (view: AppView) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigateHomeSection,
  onOpenAuth,
  onOpenPortal,
}) => {
  const { user, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { label: 'About', id: 'about' },
    { label: 'Courses', id: 'courses' },
    { label: 'Results', id: 'achievements' },
    { label: 'Admission', id: 'admission' },
    { label: 'Contact', id: 'contact' },
  ];

  const handleAction = () => {
    setMenuOpen(false);
    if (user) {
      onOpenPortal(isAdmin ? 'admin' : 'student');
    } else {
      onOpenAuth();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-lg font-bold tracking-tight text-blue-900 dark:text-blue-300 whitespace-nowrap shrink-0"
        >
          {INSTITUTE.name}
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigateHomeSection(item.id)}
              className="hover:text-blue-800 dark:hover:text-blue-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleAction}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? (isAdmin ? 'Admin Portal' : 'Student Portal') : 'Portal Login'}
          </button>

          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setMenuOpen(false);
                onNavigateHomeSection(item.id);
              }}
              className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800"
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={handleAction}
            className="w-full mt-2 py-2.5 px-4 rounded-lg bg-blue-800 text-white text-sm font-semibold hover:bg-blue-900"
          >
            {user ? (isAdmin ? 'Admin Portal' : 'Student Portal') : 'Portal Login'}
          </button>
        </div>
      )}
    </header>
  );
};
