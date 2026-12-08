import React, { useState, useRef, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { ChevronDown, Check, UserCheck } from 'lucide-react';
import { LinkedChild } from '../types/parent.types';

interface ChildSelectorProps {
  className?: string;
}

export const ChildSelector: React.FC<ChildSelectorProps> = ({ className = '' }) => {
  const { childrenList, selectedChild, setSelectedChild, isLoading } = useSelectedChild();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isLoading && !selectedChild) {
    return (
      <div className={`h-11 px-4 py-2 bg-slate-100 rounded-xl animate-pulse flex items-center gap-3 ${className}`}>
        <div className="w-7 h-7 rounded-full bg-slate-200" />
        <div className="h-4 bg-slate-200 rounded w-28" />
      </div>
    );
  }

  if (!selectedChild && childrenList.length === 0) {
    return (
      <div className={`text-xs text-slate-400 italic px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 ${className}`}>
        Chưa có học sinh liên kết
      </div>
    );
  }

  const handleSelect = (child: LinkedChild) => {
    setSelectedChild(child);
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-xl shadow-xs transition-all cursor-pointer text-left"
        title="Nhấn để chuyển đổi con em"
        aria-expanded={isOpen}
      >
        <div className="relative">
          <img
            src={selectedChild?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
            alt={selectedChild?.fullName || 'Học sinh'}
            className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/30"
          />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
        </div>

        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-900 truncate">
              {selectedChild?.fullName}
            </span>
            <span className="px-1.5 py-0.2 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-md">
              {selectedChild?.className}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
            <span>Mã: {selectedChild?.studentCode}</span>
            <span>•</span>
            <span>{selectedChild?.schoolName || 'SOMS'}</span>
          </div>
        </div>

        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 py-2 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Chọn con em ({childrenList.length})
            </span>
            <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-semibold">
              Đồng bộ tự động
            </span>
          </div>

          <div className="py-1 space-y-0.5">
            {childrenList.map((child) => {
              const isSelected = selectedChild?.studentId === child.studentId;
              return (
                <button
                  key={child.studentId}
                  onClick={() => handleSelect(child)}
                  className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <img
                    src={child.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                    alt={child.fullName}
                    className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs truncate ${isSelected ? 'font-bold text-blue-700' : 'font-semibold text-slate-900'}`}>
                        {child.fullName}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                        {child.className}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                      <span>Mã: {child.studentCode}</span>
                      <span>•</span>
                      <span>{child.relationship}</span>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-blue-600 shrink-0 ml-1" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="px-3 pt-2 mt-1 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>Mỗi con em có dữ liệu học tập độc lập</span>
          </div>
        </div>
      )}
    </div>
  );
};
