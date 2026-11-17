import React from 'react';
import { ManagementSidebar } from '../components/ManagementSidebar';
import { ManagementHeader } from '../components/ManagementHeader';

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
  return (
    <div className="min-h-screen bg-[#F4F7FB] flex font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased">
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
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          {children}
        </main>
        <footer className="border-t border-slate-200/60 bg-white/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            &copy; 2026 SOMS – Cổng Thông Tin Ban Giám Hiệu (School Operations Management System).
          </div>
          <div className="flex items-center gap-4 text-slate-500 font-medium">
            <span>Trường THPT Chuyên Thực Nghiệm SOMS</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
