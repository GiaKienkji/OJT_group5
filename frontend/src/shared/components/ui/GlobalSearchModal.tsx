import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Search, 
  X, 
  Users, 
  FileCheck, 
  CheckSquare, 
  Megaphone, 
  Shield, 
  ArrowRight, 
  History, 
  CornerDownLeft
} from 'lucide-react';
import { schoolDataStore } from '../../store/schoolDataStore';

interface SearchResultItem {
  id: string;
  category: 'users' | 'approvals' | 'tasks' | 'announcements' | 'system';
  categoryLabel: string;
  title: string;
  subtitle: string;
  badge?: string;
  route: string;
  targetId?: string;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string, targetId?: string) => void;
}

const RECENT_SEARCHES_KEY = 'soms_v2_recent_searches';

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load recent searches
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored).slice(0, 5));
      }
    } catch {
      // Ignore
    }
  }, [isOpen]);

  // Debounce search query 250ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => clearTimeout(handler);
  }, [query]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
      setDebouncedQuery('');
    }
  }, [isOpen]);

  // Search logic
  const searchResults = useMemo(() => {
    if (!debouncedQuery) return [];
    const q = debouncedQuery.toLowerCase();
    const results: SearchResultItem[] = [];

    // 1. Search Users
    const users = schoolDataStore.getUsers();
    users.forEach(u => {
      if (
        u.fullName.toLowerCase().includes(q) || 
        u.email.toLowerCase().includes(q) || 
        (u.phone && u.phone.includes(q))
      ) {
        results.push({
          id: `user-${u.id}`,
          category: 'users',
          categoryLabel: 'Tài khoản & Nhân sự',
          title: u.fullName,
          subtitle: `${u.email} • ${u.roleNamesVi?.join(', ') || 'Cán bộ'}`,
          badge: u.status === 'active' ? 'Đang hoạt động' : 'Đã khóa',
          route: '/admin/users'
        });
      }
    });

    // 2. Search Approvals
    const approvals = schoolDataStore.getApprovals();
    approvals.forEach(a => {
      if (
        a.title.toLowerCase().includes(q) || 
        (a.requesterName && a.requesterName.toLowerCase().includes(q)) || 
        a.requestType.toLowerCase().includes(q)
      ) {
        results.push({
          id: `appr-${a.id}`,
          category: 'approvals',
          categoryLabel: 'Hồ sơ & Đơn từ xét duyệt',
          title: a.title,
          subtitle: `Người nộp: ${a.requesterName || 'Cán bộ'} • Ngày: ${new Date(a.createdAt).toLocaleDateString('vi-VN')}`,
          badge: a.status === 'pending' ? 'Chờ duyệt' : a.status === 'approved' ? 'Đã duyệt' : 'Từ chối',
          route: '/management/approvals',
          targetId: a.id
        });
      }
    });

    // 3. Search Tasks
    const tasks = schoolDataStore.getTasks();
    tasks.forEach(t => {
      const assigneeStr = t.assignments?.map(as => as.assigneeName).join(', ') || t.creatorName;
      if (
        t.title.toLowerCase().includes(q) || 
        assigneeStr.toLowerCase().includes(q) || 
        (t.categoryNameVi && t.categoryNameVi.toLowerCase().includes(q))
      ) {
        results.push({
          id: `task-${t.id}`,
          category: 'tasks',
          categoryLabel: 'Nhiệm vụ & Tiến độ',
          title: t.title,
          subtitle: `Phụ trách: ${assigneeStr} • Hạn: ${t.dueDate ? new Date(t.dueDate).toLocaleDateString('vi-VN') : 'Trong kỳ'}`,
          badge: t.status === 'in_progress' ? 'Đang làm' : t.status === 'completed' ? 'Hoàn thành' : 'Quá hạn',
          route: '/management/tasks',
          targetId: t.id
        });
      }
    });

    // 4. Search Announcements
    const announcements = schoolDataStore.getAnnouncements();
    announcements.forEach(an => {
      if (an.title.toLowerCase().includes(q) || an.content.toLowerCase().includes(q)) {
        results.push({
          id: `anno-${an.id}`,
          category: 'announcements',
          categoryLabel: 'Thông báo toàn trường',
          title: an.title,
          subtitle: `Ban hành: ${new Date(an.createdAt).toLocaleDateString('vi-VN')} • Đối tượng: ${an.targetAudience}`,
          badge: an.priority === 'urgent' ? 'Hỏa tốc' : undefined,
          route: '/management/announcements',
          targetId: an.id
        });
      }
    });

    // 5. System pages matches
    const systemMatches = [
      { q: 'cấu hình năm học', title: 'Cấu hình năm học & Học kỳ (ADM-14)', route: '/admin/config' },
      { q: 'nhật ký kiểm toán', title: 'Nhật ký kiểm toán hệ thống (ADM-22)', route: '/admin/audit-logs' },
      { q: 'sao lưu phục hồi', title: 'Sao lưu & Phục hồi cơ sở dữ liệu (ADM-25)', route: '/admin/config' },
      { q: 'tình trạng hệ thống', title: 'Giám sát hạ tầng & Dịch vụ (ADM-23)', route: '/admin/health' },
      { q: 'kế hoạch phân công', title: 'Kế hoạch giáo dục & Phân công chuyên môn (MGT-03)', route: '/management/academic-plans' },
      { q: 'báo cáo toàn trường', title: 'Báo cáo hoạt động toàn trường & Niên khóa (MGT-34)', route: '/management/reports' },
    ];

    systemMatches.forEach((sm, idx) => {
      if (sm.q.includes(q) || sm.title.toLowerCase().includes(q)) {
        results.push({
          id: `sys-${idx}`,
          category: 'system',
          categoryLabel: 'Hệ thống & Cấu hình',
          title: sm.title,
          subtitle: 'Truy cập chức năng cấu hình hệ thống SOMS',
          route: sm.route
        });
      }
    });

    return results.slice(0, 15);
  }, [debouncedQuery]);

  const handleSelectItem = (item: SearchResultItem) => {
    // Save to recents
    const updated = [item.title, ...recentSearches.filter(s => s !== item.title)].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }

    onClose();
    onNavigate(item.route, item.targetId);
  };

  // Keyboard navigation: Arrow Up, Arrow Down, Enter, Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : searchResults.length - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (searchResults[selectedIndex]) {
          handleSelectItem(searchResults[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, searchResults, selectedIndex]);

  if (!isOpen) return null;

  const highlightMatch = (text: string, queryStr: string) => {
    if (!queryStr) return text;
    const parts = text.split(new RegExp(`(${queryStr})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === queryStr.toLowerCase() ? (
            <mark key={i} className="bg-yellow-200 dark:bg-yellow-900/60 text-slate-900 dark:text-yellow-100 rounded-xs px-0.5 font-bold">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  const getCategoryIcon = (category: SearchResultItem['category']) => {
    switch (category) {
      case 'users':
        return <Users className="w-4 h-4 text-blue-500" />;
      case 'approvals':
        return <FileCheck className="w-4 h-4 text-emerald-500" />;
      case 'tasks':
        return <CheckSquare className="w-4 h-4 text-amber-500" />;
      case 'announcements':
        return <Megaphone className="w-4 h-4 text-purple-500" />;
      case 'system':
      default:
        return <Shield className="w-4 h-4 text-teal-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm tài khoản, đơn từ xét duyệt, nhiệm vụ, thông báo, nhật ký..."
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        {/* Results / Suggestions Container */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {/* If query is empty: show recent searches and quick shortcuts */}
          {!debouncedQuery && (
            <div className="p-3 space-y-4">
              {recentSearches.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5" /> Tìm kiếm gần đây
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-600 dark:hover:text-blue-400 text-xs text-slate-700 dark:text-slate-300 transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Lối tắt điều hành phổ biến
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => { onClose(); onNavigate('/management/approvals'); }}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 text-left flex items-center justify-between group"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Xét duyệt đơn từ & Tờ trình</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { onClose(); onNavigate('/management/tasks'); }}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 text-left flex items-center justify-between group"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Giao việc & Tiến độ nhà trường</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { onClose(); onNavigate('/admin/audit-logs'); }}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 text-left flex items-center justify-between group"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Nhật ký kiểm toán & Phiên</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { onClose(); onNavigate('/admin/config'); }}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 text-left flex items-center justify-between group"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Cấu hình năm học & Dịch vụ</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Results list */}
          {debouncedQuery && searchResults.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Không tìm thấy mục nào khớp với &quot;<span className="font-semibold text-slate-600 dark:text-slate-300">{debouncedQuery}</span>&quot;
            </div>
          )}

          {debouncedQuery && searchResults.length > 0 && (
            searchResults.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectItem(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`p-3 rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {highlightMatch(item.title, debouncedQuery)}
                        </span>
                        {item.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      {item.categoryLabel}
                    </span>
                    {isSelected && (
                      <kbd className="p-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                        <CornerDownLeft className="w-3 h-3" />
                      </kbd>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info & shortcut tips */}
        <div className="p-3 px-5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>↑↓ di chuyển</span>
            <span>↵ chọn</span>
            <span>esc đóng</span>
          </div>
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Hệ thống Tìm kiếm Toàn cục SOMS
          </span>
        </div>
      </div>
    </div>
  );
};
