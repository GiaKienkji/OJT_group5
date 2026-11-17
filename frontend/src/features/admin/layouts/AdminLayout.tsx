import React from 'react';
import { AdminSidebar } from '../components/AdminSidebar';
import { AdminHeader } from '../components/AdminHeader';

interface AdminLayoutProps {
  currentTab: string;
  onSelectTab: (tab: string, targetId?: string) => void;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onSelectTab,
  title,
  subtitle,
  children
}) => {
  return (
    <div className="min-h-screen bg-[#F4F7FB] flex font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased">
      <AdminSidebar currentTab={currentTab} onSelectTab={onSelectTab} />
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        <AdminHeader 
          title={title} 
          subtitle={subtitle} 
          onNavigateTab={onSelectTab} 
        />
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
          {children}
        </main>
        <footer className="border-t border-slate-200/60 bg-white/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            &copy; 2026 SOMS – Cổng Quản Trị Hệ Thống (School Operations Management System).
          </div>
          <div className="flex items-center gap-4 text-slate-500 font-medium">
            <span>Trường THPT Chuyên Thực Nghiệm SOMS</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
