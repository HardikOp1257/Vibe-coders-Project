import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Leaf,
  LogOut,
  User as UserIcon,
  LogIn,
  LayoutDashboard,
  UploadCloud,
  History,
  BarChart3,
  Lightbulb,
  Sparkles,
  Bot,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { demoApi, ApiError } from '../services/api';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenAuth }) => {
  const { user, isAuthenticated, isDemoUser, logout, demoLogin, isLoading } = useAuth();
  const [demoBusy, setDemoBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload Receipt', icon: UploadCloud },
    { id: 'history', label: 'History', icon: History },
    { id: 'analytics', label: 'Impact & Analytics', icon: BarChart3 },
    { id: 'recommendations', label: 'Swaps', icon: Lightbulb },
    { id: 'eco-tips', label: 'Eco-Tips', icon: Sparkles },
    { id: 'assistant', label: 'Assistant', icon: Bot },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const handleDemoLogin = async () => {
    setDemoBusy(true);
    setNotice(null);
    try {
      await demoLogin();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Unable to open the demo account.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setResetBusy(true);
    setNotice(null);
    try {
      await demoApi.reset();
      setNotice('Demo data has been reset to the sample dataset.');
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Unable to reset demo data.');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#070D19]/80 backdrop-blur-2xl border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo */}
            <div
              className="flex items-center gap-3 cursor-pointer group shrink-0"
              onClick={() => setActiveTab('dashboard')}
            >
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 via-cyan-500/20 to-transparent border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 group-hover:shadow-glow-emerald transition-all duration-300">
                <Leaf className="w-5 h-5 text-emerald-400 transition-transform group-hover:rotate-6" />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border-2 border-[#070D19] animate-pulse" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-extrabold text-lg text-white tracking-tight">
                    Carbon<span className="text-cyan-400">Track</span>
                  </span>
                  {isAuthenticated && isDemoUser && (
                    <span className="text-[10px] font-mono uppercase bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-semibold flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      Demo Mode
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 font-medium -mt-0.5 hidden sm:block tracking-wide">
                  Personal carbon estimation from receipts
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs (Luxury Pill Group) */}
            {isAuthenticated && (
              <nav className="hidden lg:flex items-center p-1 rounded-2xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-md">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 relative ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500/15 to-emerald-500/15 text-white border border-cyan-500/30 shadow-sm shadow-cyan-500/10 font-semibold'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 transition-colors ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                      <span>{tab.label}</span>
                      {isActive && (
                        <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full" />
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* User Auth Actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {isAuthenticated && user ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white shadow-sm hover:border-white/[0.15] transition-all cursor-pointer" onClick={() => setActiveTab('profile')}>
                      <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-emerald-400 to-cyan-400 flex items-center justify-center text-[#060A12] font-bold text-[11px] ring-2 ring-emerald-500/20">
                        {user.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                      <div className="hidden sm:flex flex-col text-left">
                        <span className="font-semibold text-xs leading-none text-slate-100 max-w-[110px] truncate">{user.name}</span>
                        <span className="text-[9px] text-slate-400 font-mono leading-none mt-0.5">
                          {isDemoUser ? 'Demo account' : 'Private account'}
                        </span>
                      </div>
                    </div>
                  {isDemoUser && (
                    <button
                      onClick={handleResetDemo}
                      disabled={resetBusy}
                      title="Reset demo data to the sample dataset (demo account only)"
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-amber-500/15 text-slate-400 hover:text-amber-300 border border-white/[0.08] hover:border-amber-500/30 transition-all active:scale-95"
                    >
                      {resetBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                    </button>
                  )}
                  <button
                    onClick={logout}
                    title="Sign Out"
                    className="p-2 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 border border-white/[0.08] hover:border-rose-500/30 transition-all active:scale-95"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDemoLogin}
                    disabled={demoBusy || isLoading}
                    className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 font-medium transition-all shadow-sm"
                    title="Open the dedicated demo account with sample receipts"
                  >
                    {demoBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span>Try Demo</span>
                  </button>

                  <button
                    onClick={onOpenAuth}
                    className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 hover:brightness-110 text-[#060A12] font-bold text-xs transition-all shadow-md shadow-cyan-500/20 active:scale-95"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {notice && (
          <div className="max-w-7xl mx-auto px-4 pb-2">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
              {notice}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Navigation Row */}
        {isAuthenticated && (
          <div className="lg:hidden border-t border-white/[0.06] px-3 py-2 overflow-x-auto flex gap-1.5 bg-[#070D19]/95 backdrop-blur-xl">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 font-semibold border border-cyan-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>
    </>
  );
};
