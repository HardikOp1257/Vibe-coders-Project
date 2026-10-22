import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { healthApi, ApiError } from '../services/api';
import { DatabaseStatus } from '../types';
import {
  Leaf,
  Sparkles,
  Loader2,
  LogIn,
  UserPlus,
  AlertCircle,
  ShieldCheck,
  Database,
  HardDrive,
  Receipt as ReceiptIcon,
  BarChart3,
} from 'lucide-react';

interface LandingScreenProps {
  onOpenAuth: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({ onOpenAuth }) => {
  const { demoLogin, isLoading, error } = useAuth();
  const [demoError, setDemoError] = useState<string | null>(null);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);

  useEffect(() => {
    healthApi
      .getHealth()
      .then((res) => {
        if (res.database) setDbStatus(res.database);
      })
      .catch(() => {
        setDbStatus({ connected: false, persistent: false, mode: 'disconnected', name: null });
      });
  }, []);

  const handleDemo = async () => {
    setDemoError(null);
    try {
      await demoLogin();
    } catch (err) {
      setDemoError(err instanceof ApiError ? err.message : 'Unable to open the demo account.');
    }
  };

  const dbIndicator =
    dbStatus === null
      ? { label: 'Checking backend…', tone: 'text-slate-400' }
      : dbStatus.connected && dbStatus.persistent
      ? { label: 'Backend connected · persistent MongoDB', tone: 'text-emerald-400' }
      : dbStatus.connected && dbStatus.mode === 'memory'
      ? { label: 'Backend connected · in-memory (development) data', tone: 'text-amber-400' }
      : { label: 'Backend unavailable · check server', tone: 'text-rose-400' };

  return (
    <div className="max-w-3xl mx-auto py-10 sm:py-16 px-4 animate-fade-in">
      {/* Hero */}
      <div className="text-center space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-400/20 via-teal-400/20 to-cyan-400/20 border border-cyan-400/30 flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
          <Leaf className="w-8 h-8 text-emerald-400" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-white tracking-tight">
            Carbon<span className="text-cyan-400">Track</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Estimate the carbon footprint of your purchases from receipt OCR and
            clearly-identified illustrative emission factors.
          </p>
        </div>
      </div>

      {/* Mode selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-10">
        {/* Demo mode card */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[#091120]/85 border border-amber-500/30 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-base text-white">Demo Mode</h2>
              <p className="text-[11px] text-slate-400 font-mono">Sample data · shared demo account</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Explore a pre-populated account with synthetic sample receipts across several
            months. Upload, edit and delete freely — changes stay inside the demo account and
            are never mixed with real users' data.
          </p>
          <button
            onClick={handleDemo}
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:opacity-50 text-[#060A12] font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all active:scale-[0.99]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#060A12]" />
                <span>Preparing demo account…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#060A12]" />
                <span>Try Demo</span>
              </>
            )}
          </button>
          {demoError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{demoError}</span>
            </div>
          )}
        </div>

        {/* Self mode card */}
        <div className="p-6 sm:p-7 rounded-3xl bg-[#091120]/85 border border-cyan-500/30 shadow-2xl space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-base text-white">Your Account</h2>
              <p className="text-[11px] text-slate-400 font-mono">Private · independent data</p>
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Create a free account to record your own receipts. Your data is stored per-account,
            survives refreshes, and starts from honest empty states — no sample data, no fake
            scores.
          </p>
          <div className="space-y-2.5">
            <button
              onClick={onOpenAuth}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-[#060A12] font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 transition-all active:scale-[0.99]"
            >
              <LogIn className="w-4 h-4 text-[#060A12]" />
              <span>Sign In</span>
            </button>
            <button
              onClick={onOpenAuth}
              className="w-full py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <UserPlus className="w-4 h-4 text-cyan-400" />
              <span>Create an Account</span>
            </button>
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Feature strip */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#091120]/70 border border-white/[0.06] flex items-center gap-3">
          <ReceiptIcon className="w-5 h-5 text-cyan-400 shrink-0" />
          <span className="text-xs text-slate-300">Receipt upload & OCR extraction (Tesseract)</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#091120]/70 border border-white/[0.06] flex items-center gap-3">
          <BarChart3 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs text-slate-300">Dashboard, history & analytics from your records</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#091120]/70 border border-white/[0.06] flex items-center gap-3">
          <Database className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-xs text-slate-300">Curated eco-tips & rule-based carbon assistant</span>
        </div>
      </div>

      {/* Backend status */}
      <div className="mt-6 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-500">
        <HardDrive className="w-3.5 h-3.5" />
        <span className={dbIndicator.tone}>{dbIndicator.label}</span>
      </div>
    </div>
  );
};
