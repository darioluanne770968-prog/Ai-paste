import React from 'react';
import { History, Star, FileText, Settings, Trash2, Workflow, BarChart3, Shield, Zap, Link, Sparkles } from 'lucide-react';
import { useStore } from '../store';
import { useLicenseStore } from '../hooks/useLicense';

type Page = 'history' | 'favorites' | 'templates' | 'pipelines' | 'automation' | 'integrations' | 'analytics' | 'security' | 'settings';

interface SidebarProps {
  currentPage: Page;
  onPageChange: (page: Page) => void;
}

// Features that require Pro license
const PRO_PAGES: Page[] = ['pipelines', 'automation', 'integrations', 'analytics'];

export function Sidebar({ currentPage, onPageChange }: SidebarProps) {
  const { clearHistory, history } = useStore();
  const { isPro } = useLicenseStore();

  const menuItems = [
    { id: 'history' as Page, icon: History, label: 'History', count: history.length },
    { id: 'favorites' as Page, icon: Star, label: 'Favorites', count: history.filter(i => i.isFavorite).length },
    { id: 'templates' as Page, icon: FileText, label: 'Templates' },
    { id: 'pipelines' as Page, icon: Workflow, label: 'Pipelines' },
    { id: 'automation' as Page, icon: Zap, label: 'Automation' },
    { id: 'integrations' as Page, icon: Link, label: 'Integrations' },
    { id: 'analytics' as Page, icon: BarChart3, label: 'Analytics' },
    { id: 'security' as Page, icon: Shield, label: 'Security' },
    { id: 'settings' as Page, icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="w-48 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
      <nav className="flex-1 p-2 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onPageChange(item.id)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.count !== undefined && (
                <span className="text-xs text-gray-400 dark:text-gray-500">{item.count}</span>
              )}
              {PRO_PAGES.includes(item.id) && !isPro() && (
                <span className="flex items-center gap-0.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  <Sparkles size={8} />
                  Pro
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={clearHistory}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear History</span>
        </button>
      </div>
    </div>
  );
}
