import React from 'react';
import { 
  Home, 
  Calendar, 
  BarChart3, 
  Clock, 
  Menu 
} from 'lucide-react';

interface StudentBottomNavProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenMobile: () => void;
  unreadCount?: number;
}

export const StudentBottomNav: React.FC<StudentBottomNavProps> = ({
  currentRoute,
  onNavigate,
  onOpenMobile,
  unreadCount = 0
}) => {
  const navItems = [
    {
      id: 'dashboard',
      label: 'Tổng quan',
      route: '/student/dashboard',
      icon: Home,
      match: (r: string) => r === '/student/dashboard' || r === '/student'
    },
    {
      id: 'timetable',
      label: 'Lịch học',
      route: '/student/timetable',
      icon: Calendar,
      match: (r: string) => r.startsWith('/student/timetable')
    },
    {
      id: 'grades',
      label: 'Điểm số',
      route: '/student/grades',
      icon: BarChart3,
      match: (r: string) => r.startsWith('/student/grades')
    },
    {
      id: 'attendance',
      label: 'Điểm danh',
      route: '/student/attendance',
      icon: Clock,
      match: (r: string) => r.startsWith('/student/attendance')
    }
  ];

  return (
    <nav 
      aria-label="Thanh điều hướng di động học sinh"
      className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 z-40 px-2 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.match(currentRoute.toLowerCase());

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.route)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 cursor-pointer relative active:scale-95 ${
                isActive ? 'text-[#1877F2]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className={`p-1 rounded-xl transition-colors ${
                isActive ? 'bg-blue-50/80' : ''
              }`}>
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
              </div>
              <span className={`text-[10px] tracking-tight mt-0.5 ${
                isActive ? 'font-bold text-[#1877F2]' : 'font-medium'
              }`}>
                {item.label}
              </span>
            </button>
          );
        })}

        {/* More button - opens full drawer */}
        <button
          onClick={onOpenMobile}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-slate-500 hover:text-slate-800 transition-all duration-200 cursor-pointer relative active:scale-95"
          title="Tất cả tính năng"
        >
          <div className="p-1 rounded-xl relative">
            <Menu className="w-5 h-5 stroke-[1.75]" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white" />
            )}
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-medium">
            Thêm
          </span>
        </button>
      </div>
    </nav>
  );
};
