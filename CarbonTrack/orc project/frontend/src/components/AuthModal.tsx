import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, Mail, Lock, User, AlertCircle, Loader2, Sparkles, Leaf, Shield, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, register, demoLogin, error, clearError, isLoading } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email || !password) {
      setLocalError('Please provide both email and password.');
      return;
    }

    if (isRegister && !name) {
      setLocalError('Please enter your full name.');
      return;
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      onClose();
    } catch {
      // Error handled by AuthContext or thrown ApiError
    }
  };

  const handleTryDemo = async () => {
    setLocalError(null);
    clearError();
    try {
      await demoLogin();
      onClose();
    } catch {
      // Error handled by AuthContext
    }
  };

  const activeError = localError || error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0A101D]/95 border border-white/[0.1] rounded-3xl max-w-md w-full p-6 sm:p-8 relative shadow-2xl shadow-cyan-950/50 backdrop-blur-2xl overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-20 bg-gradient-to-b from-cyan-500/20 to-transparent blur-2xl pointer-events-none" />

        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/[0.05] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with Icon */}
        <div className="mb-6 text-center relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-400/20 via-teal-400/20 to-cyan-400/20 border border-cyan-400/30 text-cyan-400 flex items-center justify-center mx-auto mb-3.5 shadow-lg shadow-cyan-500/20">
            <Leaf className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            {isRegister ? 'Create CarbonTrack ID' : 'Welcome to CarbonTrack'}
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
            {isRegister
              ? 'Create an account to track your receipt footprints.'
              : 'Sign in to access your receipts, carbon scores, and analytics.'}
          </p>
        </div>

        {/* Demo entry */}
        {!isRegister && (
          <button
            type="button"
            onClick={handleTryDemo}
            disabled={isLoading}
            className="w-full mb-4 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/15 to-amber-500/10 hover:from-amber-500/20 hover:to-amber-500/20 border border-amber-500/30 text-xs text-amber-300 font-semibold flex items-center justify-center gap-2 transition-all group shadow-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform" />
            <span>Try Demo Account</span>
          </button>
        )}

        {/* Tab switch between Sign In and Register */}
        <div className="flex rounded-xl bg-[#060A12] p-1 mb-5 border border-white/[0.06]">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setLocalError(null);
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
              !isRegister
                ? 'bg-gradient-to-r from-white/[0.08] to-white/[0.04] text-white shadow-sm border border-white/[0.08]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setLocalError(null);
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
              isRegister
                ? 'bg-gradient-to-r from-white/[0.08] to-white/[0.04] text-white shadow-sm border border-white/[0.08]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {activeError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  className="w-full bg-[#060A12] border border-white/[0.08] rounded-xl pl-10 pr-3.5 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/20 transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@carbontrack.app"
                className="w-full bg-[#060A12] border border-white/[0.08] rounded-xl pl-10 pr-3.5 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/20 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#060A12] border border-white/[0.08] rounded-xl pl-10 pr-3.5 py-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/20 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 disabled:opacity-50 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 active:scale-[0.99] mt-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                <span>Authenticating with Node.js API...</span>
              </>
            ) : (
              <span>{isRegister ? 'Create Free CarbonTrack Account' : 'Sign In to CarbonTrack'}</span>
            )}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-slate-400">
          {isRegister ? 'Already have an account?' : 'Need an account?'}{' '}
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setLocalError(null);
            }}
            className="text-cyan-400 font-semibold hover:underline ml-1"
          >
            {isRegister ? 'Sign In instead' : 'Create one now'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
