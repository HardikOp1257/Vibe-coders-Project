import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Leaf, LogOut, User as UserIcon, LogIn } from 'lucide-react';
import AuthModal from './AuthModal';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'upload', label: 'Upload Receipt' },
    { id: 'history', label: 'History' },
    { id: 'analytics', label: 'Impact & Analytics' },
    { id: 'recommendations', label: 'Recommendations' },
    { id: 'eco-tips', label: 'Eco-Tips' },
    { id: 'assistant', label: 'AI Assistant' },
  ];

  return (
    <>
      <header className="bg-[#0D1826] border-b border-[#8FA6BC]/15 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
              <div className="w-9 h-9 rounded-lg bg-[#FF9F1C]/15 border border-[#FF9F1C]/30 flex items-center justify-center text-[#FF9F1C]">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <span className="font-[#Space_Grotesk] font-bold text-lg text-[#E9F1F7] tracking-tight">
                  Carbon<span className="text-[#4CD9E0]">Track</span>
                </span>
                <span className="hidden sm:inline-block ml-2 text-[10px] font-mono uppercase bg-[#4CD9E0]/10 text-[#4CD9E0] px-2 py-0.5 rounded border border-[#4CD9E0]/20">
                  OCR AI
                </span>
              </div>
            </div>

            {/* Nav Tabs */}
            <nav className="hidden md:flex items-center space-x-1">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#122238] text-[#4CD9E0] border border-[#8FA6BC]/20 shadow-sm'
                        : 'text-[#8FA6BC] hover:text-[#E9F1F7] hover:bg-[#0F1D2E]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* User Auth Action */}
            <div className="flex items-center gap-3">
              {isAuthenticated && user ? (
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F1D2E] border border-[#8FA6BC]/15 text-xs text-[#E9F1F7]">
                    <UserIcon className="w-3.5 h-3.5 text-[#4CD9E0]" />
                    <span className="font-medium">{user.name}</span>
                  </div>
                  <button
                    onClick={logout}
                    title="Logout"
                    className="p-2 rounded-lg bg-[#0F1D2E] hover:bg-red-500/10 text-[#8FA6BC] hover:text-red-400 border border-[#8FA6BC]/15 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4CD9E0] hover:bg-[#3ec4cb] text-[#0A121C] font-semibold text-sm transition-all shadow-md shadow-[#4CD9E0]/10"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="md:hidden border-t border-[#8FA6BC]/10 px-2 py-2 overflow-x-auto flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded text-xs whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#4CD9E0]/15 text-[#4CD9E0] font-semibold'
                  : 'text-[#8FA6BC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </>
  );
};
