import React, { useState, useEffect } from 'react';
import { useStore } from './store';
import { useLicenseStore } from './hooks/useLicense';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { ClipboardList } from './components/ClipboardList';
import { AIPanel } from './components/AIPanel';
import { TemplatePanel } from './components/TemplatePanel';
import { SettingsPanel } from './components/SettingsPanel';
import { SearchBar } from './components/SearchBar';
import { Toaster } from './components/Toaster';
import { PipelinePanel } from './components/PipelinePanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { SecurityPanel } from './components/SecurityPanel';
import { AutomationRulesPanel } from './components/AutomationRulesPanel';
import { IntegrationsPanel } from './components/IntegrationsPanel';
import { UpgradeModal } from './components/UpgradeModal';
import { ProFeature, UpgradePrompt } from './components/ProFeature';

type Page = 'history' | 'favorites' | 'templates' | 'pipelines' | 'automation' | 'integrations' | 'analytics' | 'security' | 'settings';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('history');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const { loadHistory, loadSettings, theme } = useStore();
  const { loadLicense, hasFeature } = useLicenseStore();

  useEffect(() => {
    loadHistory();
    loadSettings();
    loadLicense();

    // Listen for navigation events from main process
    window.electronAPI?.onNavigate((page: string) => {
      if (page === 'settings') {
        setCurrentPage('settings');
      }
    });
  }, []);

  useEffect(() => {
    // Apply theme
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleItemSelect = (id: string) => {
    setSelectedItemId(id);
    setShowAIPanel(true);
  };

  const renderContent = () => {
    switch (currentPage) {
      case 'history':
      case 'favorites':
        return (
          <div className="flex flex-1 overflow-hidden">
            <div className={`flex-1 flex flex-col overflow-hidden ${showAIPanel ? 'w-1/2' : 'w-full'}`}>
              <SearchBar />
              <ClipboardList
                mode={currentPage}
                onItemSelect={handleItemSelect}
                selectedId={selectedItemId}
              />
            </div>
            {showAIPanel && selectedItemId && (
              <AIPanel
                itemId={selectedItemId}
                onClose={() => setShowAIPanel(false)}
              />
            )}
          </div>
        );
      case 'templates':
        return <TemplatePanel />;
      case 'pipelines':
        return (
          <ProFeature
            feature="pipelines"
            fallback={<UpgradePrompt feature="pipelines" />}
            showLockIcon={false}
          >
            <PipelinePanel />
          </ProFeature>
        );
      case 'automation':
        return (
          <ProFeature
            feature="automation"
            fallback={<UpgradePrompt feature="automation" />}
            showLockIcon={false}
          >
            <AutomationRulesPanel />
          </ProFeature>
        );
      case 'integrations':
        return (
          <ProFeature
            feature="integrations"
            fallback={<UpgradePrompt feature="integrations" />}
            showLockIcon={false}
          >
            <IntegrationsPanel />
          </ProFeature>
        );
      case 'analytics':
        return (
          <ProFeature
            feature="analytics"
            fallback={<UpgradePrompt feature="analytics" />}
            showLockIcon={false}
          >
            <AnalyticsPanel />
          </ProFeature>
        );
      case 'security':
        return <SecurityPanel />;
      case 'settings':
        return <SettingsPanel />;
      default:
        return null;
    }
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900 rounded-lg shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
        <main className="flex-1 flex flex-col overflow-hidden">
          {renderContent()}
        </main>
      </div>
      <Toaster />
      <UpgradeModal />
    </div>
  );
}
