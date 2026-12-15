import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const SIDEBAR_BG_URL = '/assets/student-sidebar-bg.jpg';
const DEFAULT_SCHOOL_NAME = 'Trường THPT Chuyên SOMS';

export interface Tv4PortalNavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  description?: string;
  keywords?: string;
  badge?: string | number;
}

export interface Tv4PortalBottomItem {
  key: string;
  label: string;
  icon: React.ReactNode;
}

export interface Tv4PortalLayoutProps {
  portalTitle: string;
  portalIcon?: React.ReactNode;
  roleLabel: string;
  roleCode?: string;
  navItems: Tv4PortalNavItem[];
  bottomItems?: Tv4PortalBottomItem[];
  activeKey: string;
  onSelectKey: (key: string) => void;
  onOpenProfile?: () => void;
  searchPlaceholder?: string;
  children: React.ReactNode;
}

const normalizeText = (str: string) =>
  str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const Tv4PortalLayout: React.FC<Tv4PortalLayoutProps> = ({
  portalTitle,
  portalIcon,
  roleLabel,
  roleCode,
  navItems,
  bottomItems,
  activeKey,
  onSelectKey,
  onOpenProfile,
  searchPlaceholder = 'Tìm kiếm chức năng...',
  children,
}) => {
  const { user, logout, setCurrentDashboard } = useAuth();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const schoolName = user?.schoolName || DEFAULT_SCHOOL_NAME;
  const fullName = user?.fullName || 'Cán bộ SOMS';
  const initial = fullName.trim().charAt(0).toUpperCase() || 'S';
  const homeKey = navItems[0]?.key || activeKey;
  const currentItem = navItems.find((item) => item.key === activeKey);
  const currentPageLabel = currentItem?.label || portalTitle;

  const effectiveBottomItems = useMemo<Tv4PortalBottomItem[]>(() => {
    const source = bottomItems && bottomItems.length > 0 ? bottomItems : navItems;
    return source.slice(0, 4).map((item) => ({
      key: item.key,
      label: item.label,
      icon: item.icon,
    }));
  }, [bottomItems, navItems]);

  const filteredSearchItems = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    if (!q) return navItems.slice(0, 5);
    return navItems.filter((item) =>
      normalizeText(item.label).includes(q) ||
      (item.description ? normalizeText(item.description).includes(q) : false) ||
      (item.keywords ? normalizeText(item.keywords).includes(q) : false),
    );
  }, [navItems, searchQuery]);

  const openDrawer = useCallback(async () => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    if (!drawer.open) {
      drawer.showModal();
    }

    const supportsInitialTarget =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('scroll-initial-target', 'nearest');

    if (!supportsInitialTarget) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }

    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }, []);

  const closeDrawer = useCallback(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer?.open || !scroller) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, []);

  // Wire IntersectionObserver, backdrop scroll fallback, and cancel/light-dismiss for the native drawer dialog
  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const visibleThreshold = Math.max(0.001, 1 / Math.max(window.innerWidth || 1, 1));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold) {
          if (drawer.open) drawer.close();
          setIsDrawerOpen(false);
        } else if (entry.intersectionRatio >= 0.98) {
          setIsDrawerOpen(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.98] },
    );
    observer.observe(sheet);

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()');

    const onScroll = () => {
      const sheetWidth = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheetWidth));
      drawer.style.setProperty('--drawer-backdrop', String(ratio));
    };

    if (!supportsScrollTimeline) {
      scroller.addEventListener('scroll', onScroll, { passive: true });
    }

    const onDrawerClick = (event: MouseEvent) => {
      if (!sheet.contains(event.target as Node)) {
        closeDrawer();
      }
    };

    const onDrawerCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    };

    const onDrawerNativeClose = () => {
      setIsDrawerOpen(false);
    };

    drawer.addEventListener('click', onDrawerClick);
    drawer.addEventListener('cancel', onDrawerCancel);
    drawer.addEventListener('close', onDrawerNativeClose);

    return () => {
      observer.disconnect();
      if (!supportsScrollTimeline) {
        scroller.removeEventListener('scroll', onScroll);
      }
      drawer.removeEventListener('click', onDrawerClick);
      drawer.removeEventListener('cancel', onDrawerCancel);
      drawer.removeEventListener('close', onDrawerNativeClose);
    };
  }, [closeDrawer]);

  // Outside click, Ctrl+K / Cmd+K search focus, Escape dismissal, and header scroll shadow
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsDropdownOpen(false);
      }
    };

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 4);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleSelectNav = (key: string, fromDrawer = false) => {
    onSelectKey(key);
    if (fromDrawer) {
      closeDrawer();
    }
  };

  const handleSelectSearchItem = (key: string) => {
    onSelectKey(key);
    setIsSearchOpen(false);
    setIsMobileSearchOpen(false);
    setSearchQuery('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (filteredSearchItems.length > 0) {
      handleSelectSearchItem(filteredSearchItems[0].key);
    }
  };

  const renderSidebarBody = (mobileSheet: boolean) => {
    const collapsed = mobileSheet ? false : isCollapsed;
    return (
      <div
        className="flex flex-col h-full text-white select-none relative overflow-hidden bg-[#071F4F]"
        style={{
          backgroundImage: `url(${SIDEBAR_BG_URL})`,
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div
          className={`h-20 flex shrink-0 transition-all duration-300 ${
            collapsed
              ? 'flex-col items-center justify-center gap-1.5 px-2'
              : 'items-center justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelectNav(homeKey, mobileSheet)}
            className="flex items-center gap-3 cursor-pointer group min-w-0 text-left rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            title={portalTitle}
          >
            <div
              className={`${
                collapsed ? 'w-9 h-9' : 'w-10 h-10'
              } rounded-xl bg-blue-500/25 border border-white/20 text-white flex items-center justify-center shadow-inner shrink-0 group-hover:bg-blue-500/35 transition-all`}
              aria-hidden="true"
            >
              {portalIcon || <LayoutDashboard className={collapsed ? 'w-5 h-5' : 'w-6 h-6'} />}
            </div>
            <div
              className={`min-w-0 transition-all duration-300 ease-in-out ${
                collapsed
                  ? 'opacity-0 w-0 max-w-0 overflow-hidden pointer-events-none'
                  : 'opacity-100 max-w-[150px]'
              }`}
            >
              <div className="font-black text-white tracking-wider text-xl leading-none">SOMS</div>
              <div className="text-[11px] text-blue-100/90 truncate mt-1" title={schoolName}>
                {schoolName}
              </div>
            </div>
          </button>

          {mobileSheet ? (
            <button
              type="button"
              autoFocus
              onClick={closeDrawer}
              className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-white/15 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Đóng thanh menu"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              className={`hidden md:flex items-center justify-center rounded-xl text-white/85 hover:text-white hover:bg-white/20 active:scale-95 transition-all duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                collapsed
                  ? 'w-9 h-6 bg-white/15 border border-white/20 shadow-soft-xs'
                  : 'p-1.5 hover:bg-white/15'
              }`}
              title={collapsed ? 'Phóng ra (Mở rộng thanh bên)' : 'Thu gọn thanh bên'}
              aria-label={collapsed ? 'Phóng ra (Mở rộng thanh bên)' : 'Thu gọn thanh bên'}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4 text-white" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-4 h-4 text-white" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <nav
          aria-label={portalTitle}
          className="flex-1 px-3 py-3 space-y-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) => {
            const isActive = item.key === activeKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectNav(item.key, mobileSheet)}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer text-left relative overflow-hidden group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isActive
                    ? 'bg-[#1877F2] text-white font-semibold shadow-md shadow-blue-950/40'
                    : 'text-blue-100/90 hover:text-white hover:bg-white/10'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <span
                  className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-blue-200 group-hover:text-white'
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>

                <span
                  className={`truncate transition-all duration-200 ${
                    collapsed
                      ? 'opacity-0 w-0 max-w-0 pointer-events-none'
                      : 'flex-1 opacity-100 max-w-[165px]'
                  }`}
                >
                  {item.label}
                </span>

                {!collapsed && item.badge !== undefined && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                    {item.badge}
                  </span>
                )}
                {collapsed && item.badge !== undefined && (
                  <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="h-16 sm:h-20 shrink-0 pointer-events-none transition-all duration-300" />
        )}

        <div className="px-3 pb-4 pt-2 relative z-10 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (mobileSheet) closeDrawer();
              void logout();
            }}
            title="Đăng xuất khỏi hệ thống"
            className={`w-full flex items-center gap-2.5 rounded-2xl transition-all duration-200 cursor-pointer relative group overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              collapsed
                ? 'w-11 h-11 mx-auto justify-center px-0 bg-white/15 hover:bg-rose-600 text-white border border-white/25 shadow-md shadow-blue-950/40'
                : 'px-4 py-3 justify-center bg-white/15 hover:bg-rose-600 text-white border border-white/25 shadow-md shadow-blue-950/30'
            }`}
          >
            <span
              className="p-1 rounded-lg bg-white/10 group-hover:bg-white/20 transition-colors shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <LogOut className="w-4 h-4 text-white" />
            </span>
            <span
              className={`font-bold text-sm tracking-wide text-white transition-all duration-200 whitespace-nowrap ${
                collapsed
                  ? 'opacity-0 w-0 max-w-0 overflow-hidden pointer-events-none'
                  : 'opacity-100 max-w-[120px]'
              }`}
            >
              Đăng xuất
            </span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex font-['Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased tv4-shell">
      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        className={`hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] z-20 overflow-hidden ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Native <dialog> Navigation Drawer */}
      <dialog
        ref={drawerRef}
        id="tv4-mobile-drawer"
        className="tv4-drawer md:hidden"
        aria-label={portalTitle}
      >
        <div ref={scrollerRef} className="tv4-drawer-scroller">
          <nav ref={sheetRef} className="tv4-drawer-sheet bg-[#071F4F] shadow-2xl">
            {renderSidebarBody(true)}
          </nav>
        </div>
      </dialog>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Sticky Header */}
        <header
          className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b transition-shadow duration-200 ${
            isScrolled ? 'border-slate-200/90 shadow-soft-xs' : 'border-slate-200'
          }`}
        >
          <div className="px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => void openDrawer()}
                aria-expanded={isDrawerOpen}
                aria-controls="tv4-mobile-drawer"
                aria-label="Mở menu điều hướng"
                className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onSelectKey(homeKey)}
                title={`Quay về ${navItems[0]?.label || portalTitle}`}
                className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
              >
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F0F6FF] text-[#1877F2] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <School className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex items-center gap-2 truncate">
                  <span className="font-extrabold text-slate-900 text-xs sm:text-base tracking-tight truncate max-w-[140px] sm:max-w-none">
                    {schoolName}
                  </span>
                  <span className="text-slate-500 font-light hidden sm:inline" aria-hidden="true">|</span>
                  <span className="text-xs sm:text-sm text-slate-600 font-semibold hidden sm:inline whitespace-nowrap">
                    {currentPageLabel}
                  </span>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen((prev) => !prev)}
                className="md:hidden p-2 rounded-full text-slate-600 hover:text-[#1877F2] hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
                aria-label="Tìm kiếm chức năng"
                aria-expanded={isMobileSearchOpen}
              >
                {isMobileSearchOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Search className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              <div className="relative hidden md:block" ref={searchRef}>
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search
                    className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setIsSearchOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setIsSearchOpen(true);
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-64 lg:w-80 pl-9 pr-14 py-2 bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder:text-slate-500 rounded-full border border-transparent focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20 transition-all"
                  />
                  <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 bg-white border border-slate-200 rounded-md absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    Ctrl K
                  </kbd>
                </form>

                {isSearchOpen && (
                  <div className="absolute right-0 mt-2 w-80 lg:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {searchQuery.trim() ? 'Kết quả phù hợp' : 'Truy cập nhanh'}
                    </div>
                    {filteredSearchItems.length === 0 ? (
                      <div className="px-4 py-4 text-xs text-slate-600 text-center">
                        Không tìm thấy mục phù hợp.
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {filteredSearchItems.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleSelectSearchItem(item.key)}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-[#F0F6FF] flex items-center justify-between gap-2 transition-colors cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2]"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 group-hover:text-[#1877F2] truncate">
                                {item.label}
                              </div>
                              {item.description && (
                                <div className="text-[11px] text-slate-600 truncate">
                                  {item.description}
                                </div>
                              )}
                            </div>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#1877F2] shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Profile Pill & Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-2 py-1 pl-1 pr-2 rounded-full hover:bg-slate-100/80 transition-colors cursor-pointer text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
                  aria-expanded={isDropdownOpen}
                >
                  <div
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1877F2] text-white font-bold text-xs sm:text-sm flex items-center justify-center ring-2 ring-blue-500/20 shrink-0"
                    aria-hidden="true"
                  >
                    {initial}
                  </div>
                  <div className="hidden sm:block min-w-0">
                    <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[140px]">
                      {fullName}
                    </div>
                    <div className="text-[11px] text-slate-600 font-medium leading-none mt-0.5 truncate max-w-[140px]">
                      {roleLabel}
                    </div>
                  </div>
                  <ChevronDown
                    className={`hidden sm:block w-3.5 h-3.5 text-slate-500 transition-transform duration-150 ${
                      isDropdownOpen ? 'rotate-180 text-[#1877F2]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <div className="text-xs font-bold text-slate-900 truncate">{fullName}</div>
                      <div className="text-[11px] text-[#1877F2] font-semibold mt-0.5 truncate">{roleLabel}</div>
                      <div className="text-[11px] text-slate-600 truncate mt-0.5">{schoolName}</div>
                    </div>

                    {onOpenProfile && (
                      <div className="py-1 border-b border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            setIsDropdownOpen(false);
                            onOpenProfile();
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#1877F2] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2]"
                        >
                          <User className="w-4 h-4 text-slate-600" aria-hidden="true" />
                          <span>Hồ sơ cá nhân</span>
                        </button>
                      </div>
                    )}

                    {user && user.availableDashboards.length > 1 && (
                      <div className="py-1.5 px-2 border-b border-slate-100 space-y-1">
                        <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Chuyển không gian làm việc
                        </div>
                        {user.availableDashboards.map((d) => {
                          const isCurrent = roleCode
                            ? d.roleCode.toLowerCase() === roleCode.toLowerCase()
                            : false;
                          return (
                            <button
                              key={d.roleCode}
                              type="button"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                setCurrentDashboard(d.route);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2] ${
                                isCurrent
                                  ? 'bg-[#F0F6FF] text-[#1877F2]'
                                  : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                              }`}
                            >
                              <span className="truncate">{d.roleName}</span>
                              {isCurrent && (
                                <span className="text-[10px] font-bold text-[#1877F2]">Hiện tại</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          void logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-rose-600"
                      >
                        <LogOut className="w-4 h-4 text-rose-600" aria-hidden="true" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isMobileSearchOpen && (
            <div className="md:hidden px-3 pb-3 pt-1 border-t border-slate-100 bg-white space-y-2">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search
                  className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 bg-slate-100 text-xs text-slate-800 placeholder:text-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1877F2]/25 focus:bg-white"
                />
              </form>
              <div className="flex flex-wrap gap-1.5">
                {filteredSearchItems.slice(0, 4).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectSearchItem(item.key)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#F0F6FF] text-[11px] font-semibold text-slate-700 hover:text-[#1877F2] cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 pb-24 md:pb-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200/60 bg-white/70 py-4 px-4 sm:px-6 lg:px-8 text-center sm:text-left text-xs text-slate-600 flex flex-col sm:flex-row items-center justify-between gap-2 pb-24 md:pb-4">
          <div>
            &copy; 2026 SOMS - {portalTitle}
          </div>
          <div className="flex items-center gap-4 text-slate-600 font-medium">
            <span>{schoolName}</span>
          </div>
        </footer>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label={`Thanh điều hướng di động ${portalTitle}`}
          className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 z-40 px-2 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
          style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center justify-around max-w-lg mx-auto">
            {effectiveBottomItems.map((item) => {
              const isActive = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectKey(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 cursor-pointer relative active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2] ${
                    isActive ? 'text-[#1877F2]' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <div className={`p-1 rounded-xl transition-colors ${isActive ? 'bg-blue-50/80' : ''}`} aria-hidden="true">
                    {item.icon}
                  </div>
                  <span
                    className={`text-[10px] tracking-tight mt-0.5 truncate max-w-[68px] ${
                      isActive ? 'font-bold text-[#1877F2]' : 'font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => void openDrawer()}
              aria-controls="tv4-mobile-drawer"
              aria-expanded={isDrawerOpen}
              className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-slate-600 hover:text-slate-900 transition-all duration-200 cursor-pointer relative active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
              title="Tất cả tính năng"
            >
              <div className="p-1 rounded-xl relative" aria-hidden="true">
                <Menu className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 font-medium">Thêm</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
