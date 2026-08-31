import { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { DashboardTab } from './components/DashboardTab';
import { UploadTab } from './components/UploadTab';
import { HistoryTab } from './components/HistoryTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { RecommendationsTab } from './components/RecommendationsTab';
import { EcoTipsTab } from './components/EcoTipsTab';
import { AssistantTab } from './components/AssistantTab';

export function AppContent() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="min-h-screen bg-[#0A121C] text-[#E9F1F7] flex flex-col">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <DashboardTab onNavigateToUpload={() => setActiveTab('upload')} />}
        {activeTab === 'upload' && <UploadTab />}
        {activeTab === 'history' && <HistoryTab />}
        {activeTab === 'analytics' && <AnalyticsTab />}
        {activeTab === 'recommendations' && <RecommendationsTab />}
        {activeTab === 'eco-tips' && <EcoTipsTab />}
        {activeTab === 'assistant' && <AssistantTab />}
      </main>

      <footer className="border-t border-[#8FA6BC]/10 py-6 text-center text-xs text-[#8FA6BC]">
        <div className="max-w-7xl mx-auto px-4">
          <p>© {new Date().getFullYear()} CarbonTrack — Personal Carbon Footprint Tracker using Receipt OCR</p>
        </div>
      </footer>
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
