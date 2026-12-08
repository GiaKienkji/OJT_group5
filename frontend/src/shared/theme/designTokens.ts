/**
 * SOMS Design Tokens - Enterprise High-School System
 * Standardized design tokens for colors, typography, elevations, transitions, and Vietnamese formatting
 */

export const designTokens = {
  colors: {
    // Royal Blue Brand Palette
    brand: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      200: '#BFDBFE',
      300: '#93C5FD',
      400: '#60A5FA',
      500: '#3B82F6',
      600: '#2563EB', // Primary Brand Color
      700: '#1D4ED8',
      800: '#1E40AF',
      900: '#1E3A8A',
      950: '#172554',
    },
    // Accent Colors
    accent: {
      teal: '#0EA5A4',     // Secondary KPI / Healthy metrics
      tealLight: '#F0FDFA',
      purple: '#7C3AED',   // Dedicated for AI Engine & Intelligent Insights
      purpleLight: '#FAF5FF',
      indigo: '#4F46E5',
    },
    // Semantic Status Colors
    semantic: {
      success: {
        DEFAULT: '#10B981',
        light: '#ECFDF5',
        dark: '#047857',
        border: '#A7F3D0',
      },
      warning: {
        DEFAULT: '#F59E0B',
        light: '#FFFBEB',
        dark: '#B45309',
        border: '#FDE68A',
      },
      danger: {
        DEFAULT: '#EF4444',
        light: '#FEF2F2',
        dark: '#B91C1C',
        border: '#FECACA',
      },
      info: {
        DEFAULT: '#0284C7',
        light: '#F0F9FF',
        dark: '#0369A1',
        border: '#BAE6FD',
      },
    },
    // Surface & Layout
    surface: {
      page: '#F5F7FB',
      card: '#FFFFFF',
      border: '#E6EAF2',
      borderSubtle: '#F1F4F9',
      // Dark mode surfaces
      darkPage: '#0B1120',
      darkCard: '#131F37',
      darkBorder: '#1E293B',
      darkBorderSubtle: '#1E293B/60',
    },
    // Sidebar Deep Navy Gradient
    sidebar: {
      from: '#0B1528',
      via: '#0E1E38',
      to: '#071120',
      border: '#1E293B/60',
    }
  },

  typography: {
    fontFamily: "'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    sizes: {
      xs: '12px',
      sub: '13px',
      sm: '14px',
      base: '16px',
      xl: '20px',
      '2xl': '24px',
      '3xl': '32px',
    },
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
      black: 900,
    }
  },

  radii: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    full: '9999px',
  },

  shadows: {
    xs: '0 1px 2px 0 rgba(16, 24, 40, 0.05)',
    sm: '0 1px 3px 0 rgba(16, 24, 40, 0.1), 0 1px 2px -1px rgba(16, 24, 40, 0.1)',
    md: '0 4px 6px -1px rgba(37, 99, 235, 0.08), 0 2px 4px -2px rgba(16, 24, 40, 0.06)',
    lg: '0 10px 15px -3px rgba(37, 99, 235, 0.1), 0 4px 6px -4px rgba(16, 24, 40, 0.05)',
    xl: '0 20px 25px -5px rgba(37, 99, 235, 0.12), 0 8px 10px -6px rgba(16, 24, 40, 0.04)',
    glowBlue: '0 0 20px -3px rgba(37, 99, 235, 0.35)',
    glowPurple: '0 0 20px -3px rgba(124, 58, 237, 0.35)',
  },

  transitions: {
    fast: '120ms cubic-bezier(0.4, 0, 0.2, 1)',
    normal: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
    smooth: '320ms cubic-bezier(0.4, 0, 0.2, 1)',
  }
};

/**
 * Standard Vietnamese Number Formatting Helpers
 */
export const formatVNNumber = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null || value === '') return '0';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '0';
  return new Intl.NumberFormat('vi-VN').format(num);
};

export const formatVNCurrency = (amount: number | string | undefined | null): string => {
  if (amount === undefined || amount === null || amount === '') return '0 ₫';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '0 ₫';
  return `${new Intl.NumberFormat('vi-VN').format(num)} ₫`;
};

export const formatVNPercent = (rate: number | string | undefined | null, decimals: number = 1): string => {
  if (rate === undefined || rate === null || rate === '') return '0,0%';
  const num = typeof rate === 'string' ? parseFloat(rate) : rate;
  if (isNaN(num)) return '0,0%';
  return `${num.toFixed(decimals).replace('.', ',')}%`;
};

export const formatVNDateTime = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '—';
  
  const timeStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const dateStr = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${timeStr} • ${dateStr}`;
};

export const getTimeGreeting = (name?: string): { greeting: string; periodText: string; icon: string } => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return {
      greeting: `Chào buổi sáng${name ? ', ' + name : ''}!`,
      periodText: 'Chúc Thầy/Cô một ngày làm việc và điều hành hiệu quả.',
      icon: '🌅'
    };
  }
  if (hour >= 12 && hour < 18) {
    return {
      greeting: `Chào buổi chiều${name ? ', ' + name : ''}!`,
      periodText: 'Theo dõi tiến độ giảng dạy và cập nhật các phê duyệt trọng tâm.',
      icon: '☀️'
    };
  }
  return {
    greeting: `Chào buổi tối${name ? ', ' + name : ''}!`,
    periodText: 'Hệ thống đã tổng hợp báo cáo vận hành toàn trường trong ngày.',
    icon: '🌙'
  };
};
