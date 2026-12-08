import React from 'react';
import { LucideIcon, ArrowUpRight } from 'lucide-react';

interface ParentOverviewCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  onClick?: () => void;
  statusBadge?: {
    text: string;
    variant: 'success' | 'warning' | 'info' | 'danger';
  };
}

export const ParentOverviewCard: React.FC<ParentOverviewCardProps> = ({
  title,
  value,
  subValue,
  icon: Icon,
  iconColor,
  iconBg,
  onClick,
  statusBadge
}) => {
  const badgeStyles = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200'
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white p-5 rounded-2xl border border-slate-200 shadow-xs transition-all duration-200 ${
        onClick ? 'hover:border-blue-300 hover:shadow-md cursor-pointer group' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className={`w-10 h-10 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}>
          <Icon className="w-5 h-5" />
        </div>
        {statusBadge && (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeStyles[statusBadge.variant]}`}>
            {statusBadge.text}
          </span>
        )}
      </div>

      <div className="text-xs font-semibold text-slate-500 mb-1">{title}</div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          {value}
        </div>
        {onClick && (
          <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
        )}
      </div>
      {subValue && (
        <div className="text-[11px] text-slate-400 mt-1 font-medium truncate">
          {subValue}
        </div>
      )}
    </div>
  );
};
