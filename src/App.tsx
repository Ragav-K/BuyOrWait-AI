import React, { useState, useEffect } from 'react';
import { sampleUserProfiles } from './data/sampleDataset';
import { UserFinancialProfile } from './types';
import { Navbar } from './components/Navbar';
import { InteractiveAdvisor } from './components/InteractiveAdvisor';
import { PersonalizationComparison } from './components/PersonalizationComparison';
import { BatchEvaluation } from './components/BatchEvaluation';
import { ProfileEditor } from './components/ProfileEditor';
import {
  Download,
  FileSpreadsheet,
  Archive,
  FileText,
  X,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import JSZip from 'jszip';

export default function App() {
  const [activeTab, setActiveTab] = useState<'advisor' | 'compare' | 'batch' | 'profile'>('advisor');
  const [profiles, setProfiles] = useState<Record<string, UserFinancialProfile>>(sampleUserProfiles);
  const [activeProfileId, setActiveProfileId] = useState<string>('user_alex');
  const [aiStatus, setAiStatus] = useState({ aiEnabled: false, model: 'gemini-3.8-flash' });
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('buyorwait_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('buyorwait_theme', theme);
    } catch (e) {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setAiStatus({
          aiEnabled: data.aiEnabled,
          model: data.model || 'gemini-3.8-flash',
        });
      })
      .catch((err) => console.warn('Health check error:', err));
  }, []);

  const activeProfile = profiles[activeProfileId] || profiles.user_alex;

  const handleProfileUpdated = (updated: UserFinancialProfile) => {
    setProfiles((prev) => ({
      ...prev,
      [updated.id]: updated,
    }));
  };

  const downloadCsv = async () => {
    try {
      const res = await fetch('/api/batch-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customProfiles: profiles }),
      });
      const data = await res.json();
      const blob = new Blob([data.csvOutput], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'output.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
    }
  };

  const downloadLog = async () => {
    try {
      const res = await fetch('/api/transcript-logs');
      const text = await res.text();
      const blob = new Blob([text || 'Execution log started\n'], {
        type: 'text/plain;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'log.txt');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error(e);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    const codeFolder = zip.folder('code');

    const filesToInclude = [
      'package.json',
      'tsconfig.json',
      'server.ts',
      'src/types.ts',
      'src/utils/financialEngine.ts',
      'src/data/sampleDataset.ts',
      'src/components/InteractiveAdvisor.tsx',
      'src/components/ForecastChart.tsx',
      'src/components/PersonalizationComparison.tsx',
      'src/components/BatchEvaluation.tsx',
      'src/components/MediaUploader.tsx',
      'src/components/ProfileEditor.tsx',
      'src/App.tsx',
    ];

    for (const filePath of filesToInclude) {
      try {
        const resp = await fetch(`/${filePath}`);
        if (resp.ok) {
          const text = await resp.text();
          codeFolder?.file(filePath, text);
        }
      } catch (err) {
        console.warn(`Could not add ${filePath}:`, err);
      }
    }

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'code.zip');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-stone-950 text-stone-900 dark:text-stone-100 font-sans antialiased transition-colors duration-200">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        aiStatus={aiStatus}
        onQuickExport={() => setShowExportModal(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'advisor' && (
          <InteractiveAdvisor
            currentProfile={activeProfile}
            profiles={profiles}
            onSelectProfile={(id) => setActiveProfileId(id)}
            onProfileUpdated={handleProfileUpdated}
          />
        )}

        {activeTab === 'compare' && <PersonalizationComparison />}

        {activeTab === 'batch' && <BatchEvaluation customProfiles={profiles} />}

        {activeTab === 'profile' && (
          <ProfileEditor
            currentProfile={activeProfile}
            onSaveProfile={handleProfileUpdated}
          />
        )}
      </main>

      {showExportModal && (
        <div className="fixed inset-0 bg-stone-900/60 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-stone-900 rounded-2xl max-w-lg w-full p-6 shadow-xl border border-stone-200 dark:border-stone-800 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-stone-800 flex items-center justify-center text-white border border-transparent dark:border-stone-700">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    HackerRank Submission Deliverables
                  </h3>
                  <p className="text-xs text-stone-700 dark:text-stone-300">
                    Download the three required submission files
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExportModal(false)}
                className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
                      1. Predictions CSV (output.csv)
                    </span>
                    <span className="text-[11px] text-stone-700 dark:text-stone-300">
                      Populated output for requests.csv with all 7 schema fields.
                    </span>
                  </div>
                </div>
                <button
                  onClick={downloadCsv}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                >
                  Download
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-3">
                  <Archive className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
                      2. Clean Code Zip (code.zip)
                    </span>
                    <span className="text-[11px] text-stone-700 dark:text-stone-300">
                      Code folder excluding node_modules and virtualenvs.
                    </span>
                  </div>
                </div>
                <button
                  onClick={downloadZip}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
                >
                  Download
                </button>
              </div>

              <div className="flex items-center justify-between p-3.5 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100 block">
                      3. Chat & Reasoning Transcript (log.txt)
                    </span>
                    <span className="text-[11px] text-stone-700 dark:text-stone-300">
                      Execution timestamps and decisions for the AI Judge interview.
                    </span>
                  </div>
                </div>
                <button
                  onClick={downloadLog}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs"
                >
                  Download
                </button>
              </div>
            </div>

            <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl text-xs text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Every row is checked for buffer violations before export, and matches the schema in the problem statement.
              </span>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 py-6 mt-16 text-center text-xs text-stone-700 dark:text-stone-400 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>Buy or Wait? — 2026</p>
          <div className="flex items-center gap-4 text-stone-700 dark:text-stone-400 font-medium">
            <span>Cashflow simulator</span>
            <span>•</span>
            <span>Gemini-assisted explanations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

