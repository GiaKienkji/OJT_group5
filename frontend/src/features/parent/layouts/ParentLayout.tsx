import React, { useState, useEffect } from 'react';
import { ParentSidebar } from '../components/ParentSidebar';
import { ParentHeader } from '../components/ParentHeader';
import { ParentBottomNav } from '../components/ParentBottomNav';
import { StudentFeedbackHost } from '../../student/components/StudentFeedbackHost';
import { useParentProfile } from '../hooks/useParentProfile';
import { SelectedChildProvider, useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { useAuth } from '../../../context/AuthContext';
import { School, Users, BellRing, X } from 'lucide-react';

interface ParentLayoutProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
  unreadCount?: number;
}

const ParentLayoutContent: React.FC<ParentLayoutProps> = ({
  currentRoute,
  onNavigate,
  children,
  unreadCount = 0
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user } = useAuth();
  const { profile } = useParentProfile();
  const { selectedChild } = useSelectedChild();
  const [liveUnreadCount, setLiveUnreadCount] = useState<number>(unreadCount);
  const [realtimeBanner, setRealtimeBanner] = useState<{
    title: string;
    message: string;
    route: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    const syncUnread = async () => {
      try {
        const list = await parentApi.getAnnouncements(selectedChild?.studentId);
        if (mounted) {
          setLiveUnreadCount(list.filter((a) => !a.isRead).length);
        }
      } catch {
        // Keep current count
      }
    };
    void syncUnread();
    const onUpdated = () => {
      void syncUnread();
    };
    window.addEventListener('soms-parent-announcements-updated', onUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('soms-parent-announcements-updated', onUpdated);
    };
  }, [selectedChild?.studentId]);

  // Real-time SSE notification stream
  useEffect(() => {
    let es: EventSource | null = null;
    try {
      const token = localStorage.getItem('soms_access_token') || sessionStorage.getItem('soms_access_token');
      const streamUrl = token
        ? `/api/parent/notifications/stream?access_token=${encodeURIComponent(token)}`
        : '/api/parent/notifications/stream';
      es = new EventSource(streamUrl);
      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          window.dispatchEvent(new Event('soms-parent-announcements-updated'));
          window.dispatchEvent(new CustomEvent('soms-parent-realtime', { detail: data }));
          if (data?.title) {
            setRealtimeBanner({
              title: data.title,
              message: data.message || '',
              route: data.route || '/parent/announcements'
            });
            setTimeout(() => setRealtimeBanner(null), 7000);
          }
        } catch {
          // Ignore malformed SSE payload
        }
      };
    } catch {
      // Ignore if EventSource is unavailable
    }
    return () => {
      if (es) es.close();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased">
      {/* Sidebar (Desktop persistent + Mobile drawer) */}
      <ParentSidebar
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        schoolName={user?.schoolName || profile?.schoolName}
        unreadCount={liveUnreadCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Header */}
        <ParentHeader
          currentRoute={currentRoute}
          onNavigate={onNavigate}
          onOpenMobile={() => setIsMobileOpen(true)}
          profile={profile}
          unreadCount={liveUnreadCount}
        />

        {/* Selected Child Active Context Banner (subtle bar on mobile or secondary hint) */}
        {selectedChild && (
          <div className="sm:hidden bg-blue-50/70 border-b border-blue-100 px-4 py-2 flex items-center justify-between text-xs text-blue-900">
            <div className="flex items-center gap-2 truncate">
              <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="font-semibold truncate">Đang xem: {selectedChild.fullName}</span>
            </div>
            <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-md shrink-0">
              {selectedChild.className}
            </span>
          </div>
        )}

        {/* Page Content Viewport */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 pb-24 md:pb-8">
          {children}
        </main>

        {/* Enterprise Footer */}
        <footer className="border-t border-slate-200/60 bg-white/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2 pb-24 md:pb-4">
          <div>
            &copy; 2026 SOMS – Cổng Thông Tin Phụ Huynh (School Operations Management System).
          </div>
          <div className="flex items-center gap-4 text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <School className="w-3.5 h-3.5 text-slate-400" />
              {user?.schoolName || profile?.schoolName || 'Trường THPT Chuyên SOMS'}
            </span>
          </div>
        </footer>

        {/* Mobile Bottom Navigation Bar */}
        <ParentBottomNav
          currentRoute={currentRoute}
          onNavigate={onNavigate}
          onOpenMobile={() => setIsMobileOpen(true)}
          unreadCount={liveUnreadCount}
        />
      </div>

      {/* Global Toast & Confirm Modal Host */}
      <StudentFeedbackHost />

      {/* Real-time Push Toast */}
      {realtimeBanner && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-full bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-bold text-white line-clamp-1">{realtimeBanner.title}</div>
              {realtimeBanner.message && (
                <div className="text-slate-300 text-[11px] mt-0.5 line-clamp-2">{realtimeBanner.message}</div>
              )}
              <button
                onClick={() => {
                  const target = realtimeBanner.route;
                  setRealtimeBanner(null);
                  onNavigate(target);
                }}
                className="mt-2 text-[11px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                Xem ngay →
              </button>
            </div>
            <button
              onClick={() => setRealtimeBanner(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const ParentLayout: React.FC<ParentLayoutProps> = (props) => {
  return (
    <SelectedChildProvider>
      <ParentLayoutContent {...props} />
    </SelectedChildProvider>
  );
};
