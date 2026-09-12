import React from 'react';
import {
  ShieldCheck,
  Scale,
  FileSpreadsheet,
  Settings,
  Sparkles,
  Download,
  Sun,
  Moon,
} from 'lucide-react';

interface NavbarProps {
  activeTab: 'advisor' | 'compare' | 'batch' | 'profile';
  setActiveTab: (tab: 'advisor' | 'compare' | 'batch' | 'profile') => void;
  aiStatus: { aiEnabled: boolean; model: string };
  onQuickExport: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  aiStatus,
  onQuickExport,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 sticky top-0 z-50 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-900 dark:bg-stone-800 flex items-center justify-center text-white shadow-xs border border-transparent dark:border-stone-700">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-lg text-stone-900 dark:text-stone-100 tracking-tight">
                  BuyOrWait AI
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Financial Agent
                </span>
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-400 hidden sm:block">
                Personalized Cashflow & Affordability Intelligence
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800/80 p-1 rounded-xl">
            <button
              id="nav-tab-advisor"
              onClick={() => setActiveTab('advisor')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'advisor'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Affordability Advisor</span>
            </button>

            <button
              id="nav-tab-compare"
              onClick={() => setActiveTab('compare')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'compare'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Scale className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>2-User Comparison</span>
            </button>

            <button
              id="nav-tab-batch"
              onClick={() => setActiveTab('batch')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'batch'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Evaluation & CSV</span>
            </button>

            <button
              id="nav-tab-profile"
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'profile'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-700 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              <Settings className="w-4 h-4 text-stone-700 dark:text-stone-400" />
              <span>Cashflow Profile</span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-xs text-stone-700 dark:text-stone-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  aiStatus.aiEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'
                }`}
              />
              <span>{aiStatus.aiEnabled ? 'Gemini 3.8 Flash' : 'Deterministic Engine'}</span>
            </div>

            <button
              id="theme-toggle-btn"
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors shadow-xs cursor-pointer flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-stone-700" />
              )}
            </button>

            <button
              id="btn-quick-export"
              onClick={onQuickExport}
              title="Download Submission Bundle (output.csv, code.zip, log.txt)"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Submission</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
