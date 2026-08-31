import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, Mail, Lock, User, AlertCircle, Loader2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, register, error, clearError, isLoading } = useAuth();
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

  const toggleMode = () => {
    setIsRegister(!isRegister);
    setLocalError(null);
    clearError();
  };

  const activeError = localError || error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0F1D2E] border border-[#8FA6BC]/20 rounded-2xl max-w-md w-full p-6 relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#8FA6BC] hover:text-[#E9F1F7] p-1 rounded-lg hover:bg-[#122238] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7]">
            {isRegister ? 'Create an Account' : 'Welcome Back'}
          </h2>
          <p className="text-sm text-[#8FA6BC] mt-1">
            {isRegister
              ? 'Join CarbonTrack to track and reduce your carbon footprint'
              : 'Sign in to access your receipt history & statistics'}
          </p>
        </div>

        {activeError && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-[#8FA6BC] mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8FA6BC] absolute left-3 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full bg-[#0D1826] border border-[#8FA6BC]/20 rounded-lg pl-9 pr-3 py-2 text-sm text-[#E9F1F7] placeholder-[#5C7085] focus:outline-none focus:border-[#4CD9E0]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#8FA6BC] mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8FA6BC] absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full bg-[#0D1826] border border-[#8FA6BC]/20 rounded-lg pl-9 pr-3 py-2 text-sm text-[#E9F1F7] placeholder-[#5C7085] focus:outline-none focus:border-[#4CD9E0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8FA6BC] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8FA6BC] absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#0D1826] border border-[#8FA6BC]/20 rounded-lg pl-9 pr-3 py-2 text-sm text-[#E9F1F7] placeholder-[#5C7085] focus:outline-none focus:border-[#4CD9E0]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-lg bg-[#4CD9E0] hover:bg-[#3ec4cb] disabled:opacity-50 text-[#0A121C] font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#4CD9E0]/10"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>{isRegister ? 'Register Account' : 'Sign In'}</span>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-[#8FA6BC]">
          {isRegister ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button
            onClick={toggleMode}
            className="text-[#4CD9E0] font-semibold hover:underline"
          >
            {isRegister ? 'Sign In' : 'Create Account'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
