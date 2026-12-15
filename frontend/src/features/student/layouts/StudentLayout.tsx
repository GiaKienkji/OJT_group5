import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { StudentSidebar } from '../components/StudentSidebar';
import { StudentHeader } from '../components/StudentHeader';
import { StudentBottomNav } from '../components/StudentBottomNav';
import { StudentFeedbackHost } from '../components/StudentFeedbackHost';
import { useStudentProfile } from '../hooks/useStudentProfile';
import { useStudentAnnouncements } from '../context/StudentAnnouncementsContext';
import { useAuth } from '../../../context/AuthContext';

interface LiveStudentNotification {
  type: string;
  title: string;
  message: string;
  route?: string;
  timestamp?: string;
}

export const StudentYearContext = React.createContext<string | undefined>(undefined);

interface StudentLayoutProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
  unreadCount?: number;
}

export const StudentLayout: React.FC<StudentLayoutProps> = ({
  currentRoute,
  onNavigate,
  children,
  unreadCount: propUnreadCount
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [liveToast, setLiveToast] = useState<LiveStudentNotification | null>(null);
  const { user } = useAuth();
  const { profile } = useStudentProfile();

  // Try to use unreadCount from context for real-time reactivity
  let contextUnreadCount: number | undefined;
  try {
    const announcementsContext = useStudentAnnouncements();
    contextUnreadCount = announcementsContext.unreadCount;
  } catch {
    // If not wrapped in provider, fallback to prop
  }

  const effectiveUnreadCount = propUnreadCount !== undefined ? propUnreadCount : (contextUnreadCount ?? 0);

  // Real-time Server-Sent Events (SSE) stream for Student Portal notifications
  useEffect(() => {
    const streamUrl = profile?.id
      ? `/api/student/notifications/stream?studentId=${encodeURIComponent(profile.id)}`
      : '/api/student/notifications/stream';

    let es: EventSource | null = null;
    try {
      es = new EventSource(streamUrl);
      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as LiveStudentNotification;
          if (parsed?.title) {
            setLiveToast(parsed);
            setTimeout(() => {
              setLiveToast((curr) => (curr === parsed ? null : curr));
            }, 6000);
          }
        } catch {
          // Ignore non-JSON heartbeat payloads
        }
      };
    } catch {
      // Ignore SSE errors if browser blocks or offline
    }

    return () => {
      if (es) es.close();
    };
  }, [profile?.id]);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased">
      {/* Sidebar (Desktop persistent + Mobile drawer) */}
      <StudentSidebar
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        schoolName={user?.schoolName || profile?.schoolName}
        unreadCount={effectiveUnreadCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Header */}
        <StudentHeader
          currentRoute={currentRoute}
          onNavigate={onNavigate}
          onOpenMobile={() => setIsMobileOpen(true)}
          profile={profile}
          unreadCount={effectiveUnreadCount}
        />

        {/* Page Content Viewport */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 pb-24 md:pb-8">
          <StudentYearContext.Provider value={profile?.academicYear}>{children}</StudentYearContext.Provider>
        </main>

        {/* Enterprise Footer */}
        <footer className="border-t border-slate-200/60 bg-white/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2 pb-24 md:pb-4">
          <div>
            &copy; 2026 SOMS – Cổng Thông Tin Học Sinh (School Operations Management System).
          </div>
          <div className="flex items-center gap-4 text-slate-500 font-medium">
            <span>{user?.schoolName || profile?.schoolName || 'Trường THPT Chuyên SOMS'}</span>
          </div>
        </footer>

        {/* Mobile Bottom Navigation Bar */}
        <StudentBottomNav
          currentRoute={currentRoute}
          onNavigate={onNavigate}
          onOpenMobile={() => setIsMobileOpen(true)}
          unreadCount={effectiveUnreadCount}
        />
      </div>

      {/* Global Student Toast & Confirm Modal Host */}
      <StudentFeedbackHost />

      {/* Real-time SSE Toast Notification */}
      {liveToast && (
        <div className="fixed top-20 right-4 z-[60] max-w-sm w-full bg-white border border-blue-100 shadow-2xl rounded-2xl p-3.5 flex items-start gap-3 animate-fade-up">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-900 truncate">{liveToast.title}</span>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{liveToast.message}</p>
            {liveToast.route && (
              <button
                type="button"
                onClick={() => {
                  onNavigate(liveToast.route!);
                  setLiveToast(null);
                }}
                className="mt-1.5 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Xem ngay →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
