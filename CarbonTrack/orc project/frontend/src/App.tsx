import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LandingScreen } from './components/LandingScreen';
import { AuthModal } from './components/AuthModal';
import { DashboardTab } from './components/DashboardTab';
import { UploadTab } from './components/UploadTab';
import { HistoryTab } from './components/HistoryTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { RecommendationsTab } from './components/RecommendationsTab';
import { EcoTipsTab } from './components/EcoTipsTab';
import { AssistantTab } from './components/AssistantTab';
import { ProfileTab } from './components/ProfileTab';

export function AppContent() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const openAuth = () => setIsAuthModalOpen(true);
  const closeAuth = () => setIsAuthModalOpen(false);

  return (
    <div className="min-h-screen bg-[#060A12] text-[#F1F5F9] flex flex-col relative overflow-hidden font-sans selection:bg-cyan-500/25 selection:text-cyan-300">
      {/* Multi-layered atmospheric lighting mesh */}
      <div className="fixed top-0 left-1/4 w-[800px] h-[500px] bg-cyan-500/[0.04] rounded-full blur-[160px] pointer-events-none -z-0 animate-pulseSlow" />
      <div className="fixed top-1/3 right-10 w-[600px] h-[600px] bg-emerald-500/[0.04] rounded-full blur-[180px] pointer-events-none -z-0" />
      <div className="fixed bottom-10 left-10 w-[700px] h-[600px] bg-amber-500/[0.03] rounded-full blur-[200px] pointer-events-none -z-0" />

      {/* High-precision grid pattern */}
      <div className="fixed inset-0 tech-grid-pattern opacity-70 pointer-events-none -z-0" />

      {/* Telemetry live status top strip */}
      <div className="relative z-50 bg-[#070D19]/90 border-b border-white/[0.06] text-[11px] text-slate-400 py-1.5 px-4 backdrop-blur-md hidden sm:block">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              OCR & Carbon Estimation Ready
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400 font-mono text-[10px]">Tesseract OCR + Illustrative Emission Factors</span>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-slate-400">
            <span className="hover:text-cyan-400 transition-colors cursor-default">Illustrative estimates, not measured values</span>
          </div>
        </div>
      </div>

      {/* Sticky Enterprise Header */}
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} onOpenAuth={openAuth} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10 animate-fade-in">
        {!isAuthenticated ? (
          <LandingScreen onOpenAuth={openAuth} />
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardTab onNavigateToUpload={() => setActiveTab('upload')} />}
            {activeTab === 'upload' && <UploadTab />}
            {activeTab === 'history' && <HistoryTab />}
            {activeTab === 'analytics' && <AnalyticsTab />}
            {activeTab === 'recommendations' && <RecommendationsTab />}
            {activeTab === 'eco-tips' && <EcoTipsTab />}
            {activeTab === 'assistant' && <AssistantTab />}
            {activeTab === 'profile' && <ProfileTab />}
          </>
        )}
      </main>

      {/* Enterprise Luxury Footer */}
      <footer className="border-t border-white/[0.07] bg-[#070D19]/90 backdrop-blur-2xl py-8 text-xs text-slate-400 relative z-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="font-heading font-bold text-white tracking-tight text-sm">
                Carbon<span className="text-cyan-400">Track</span>
              </span>
            </div>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span className="text-slate-400">Personal carbon footprint estimation from receipts</span>
          </div>

          <div className="flex items-center gap-6 text-slate-400 font-mono text-[11px]">
            <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-slate-300">
              FastAPI OCR • Node/Express • React
            </span>
            <span>© {new Date().getFullYear()} CarbonTrack</span>
          </div>
        </div>
      </footer>

      <AuthModal isOpen={isAuthModalOpen} onClose={closeAuth} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
