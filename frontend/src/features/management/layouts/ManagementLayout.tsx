import React, { useState, useEffect } from 'react';
import { ManagementSidebar } from '../components/ManagementSidebar';
import { ManagementHeader } from '../components/ManagementHeader';
import { ChevronRight, Home } from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

interface ManagementLayoutProps {
  currentTab: string;
  onSelectTab: (tab: string, targetId?: string) => void;
  title: string;
  subtitle: string;
  pendingCount?: number;
  children: React.ReactNode;
}

export const ManagementLayout: React.FC<ManagementLayoutProps> = ({
  currentTab,
  onSelectTab,
  title,
  subtitle,
  children
}) => {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [schoolName, setSchoolName] = useState(() => schoolDataStore.getSchoolConfig().name || 'Trường THPT Chuyên SOMS');

  useEffect(() => {
    const sync = () => setSchoolName(schoolDataStore.getSchoolConfig().name || 'Trường THPT Chuyên SOMS');
    sync();
    return schoolDataStore.subscribe(sync);
  }, []);

  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => setIsTransitioning(false), 120);
    return () => clearTimeout(timer);
  }, [currentTab]);

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#0B1120] flex font-['Be_Vietnam_Pro','Plus_Jakarta_Sans',sans-serif] text-slate-900 dark:text-slate-100 antialiased transition-colors duration-200">
      <ManagementSidebar 
        currentTab={currentTab} 
        onSelectTab={onSelectTab} 
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        <ManagementHeader 
          title={title} 
          subtitle={subtitle} 
          onNavigateTab={onSelectTab} 
        />

        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 select-none pb-1">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>BGH</span>
            </button>
            <ChevronRight className="w-3 h-3 text-slate-300 dark:text-slate-700" />
            <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-xs sm:max-w-md">
              {title.split('(')[0].trim()}
            </span>
          </nav>

          {/* Main content with smooth transition */}
          <div className={`transition-opacity duration-150 ${isTransitioning ? 'opacity-40 scale-[0.998]' : 'opacity-100 scale-100'}`}>
            {children}
          </div>
        </main>

        <footer className="border-t border-slate-200/60 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-400 dark:text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 transition-colors">
          <div>
            &copy; 2026 SOMS – Cổng Thông Tin Ban Giám Hiệu (School Operations Management System).
          </div>
          <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400 font-medium">
            <span>{schoolName} • Đà Nẵng</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
