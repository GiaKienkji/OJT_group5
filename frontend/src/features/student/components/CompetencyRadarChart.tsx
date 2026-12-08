import React from 'react';
import { SubjectGrade } from '../types/student.types';
import { Compass, Sparkles, TrendingUp } from 'lucide-react';

interface CompetencyRadarChartProps {
  subjects: SubjectGrade[];
}

export const CompetencyRadarChart: React.FC<CompetencyRadarChartProps> = ({ subjects }) => {
  // Helper to get average for a set of codes
  const getGroupAvg = (codes: string[]): number => {
    const matched = subjects.filter(s => codes.includes(s.subjectCode));
    const valid = matched.filter(s => s.scoreNumeric !== null && s.scoreNumeric !== undefined).map(s => s.scoreNumeric!);
    if (valid.length === 0) {
      // Check if GDTC is included and passed
      if (codes.includes('GDTC')) {
        const gdtc = matched.find(s => s.subjectCode === 'GDTC');
        return gdtc?.evaluation === 'Đạt' || gdtc?.ddgCk === 'Đ' ? 9.5 : 5.0;
      }
      return 8.0;
    }
    const sum = valid.reduce((a, b) => a + b, 0);
    return Math.round((sum / valid.length) * 10) / 10;
  };

  const khtnAvg = getGroupAvg(['TOAN', 'LY', 'HOA', 'SINH']);
  const khxhAvg = getGroupAvg(['VAN', 'SU', 'DIA']);
  const nnThAvg = getGroupAvg(['ANH', 'TIN']);
  const tcAvg = getGroupAvg(['GDTC']);

  const axes = [
    { label: 'Khoa học Tự nhiên', sub: 'Toán, Lý, Hóa, Sinh', value: khtnAvg, color: '#2563eb' },
    { label: 'Khoa học Xã hội', sub: 'Văn, Sử, Địa', value: khxhAvg, color: '#f59e0b' },
    { label: 'Ngoại ngữ & Tin học', sub: 'Tiếng Anh, Tin học', value: nnThAvg, color: '#10b981' },
    { label: 'Thể chất & Kỹ năng', sub: 'GDTC & Hoạt động', value: tcAvg, color: '#8b5cf6' }
  ];

  // Radar geometry: center at (150, 150), radius = 100
  const cx = 150;
  const cy = 150;
  const maxRadius = 100;
  const numAxes = axes.length;

  const getCoordinates = (index: number, val: number) => {
    // 4 axes: Top (0), Right (1), Bottom (2), Left (3)
    // angle in radians: -pi/2 + index * (2*pi/4)
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / numAxes;
    const r = (val / 10) * maxRadius;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return { x, y };
  };

  const polygonPoints = axes.map((a, i) => {
    const { x, y } = getCoordinates(i, a.value);
    return `${x},${y}`;
  }).join(' ');

  // Levels for background grid: 2.5, 5.0, 7.5, 10.0
  const levels = [0.25, 0.5, 0.75, 1.0];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">Biểu đồ Phân tích Năng lực</h3>
            <p className="text-xs text-slate-500">Đánh giá cân đối giữa các khối tổ hợp môn học</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Sparkles className="w-3 h-3" />
          Thế mạnh: KHTN & Công nghệ
        </span>
      </div>

      {/* Main Grid: Chart + Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Radar SVG */}
        <div className="md:col-span-7 flex justify-center py-2">
          <svg viewBox="0 0 300 300" className="w-full max-w-[280px] h-auto overflow-visible select-none">
            {/* Background Rings */}
            {levels.map((level, idx) => {
              const ringPoints = axes.map((_, i) => {
                const angle = -Math.PI / 2 + (i * 2 * Math.PI) / numAxes;
                const r = level * maxRadius;
                return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
              }).join(' ');
              return (
                <polygon
                  key={idx}
                  points={ringPoints}
                  fill={idx === levels.length - 1 ? '#f8fafc' : 'none'}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray={idx < levels.length - 1 ? '3 3' : 'none'}
                />
              );
            })}

            {/* Axis Lines */}
            {axes.map((_, i) => {
              const { x, y } = getCoordinates(i, 10);
              return (
                <line
                  key={i}
                  x1={cx}
                  y1={cy}
                  x2={x}
                  y2={y}
                  stroke="#cbd5e1"
                  strokeWidth="1"
                />
              );
            })}

            {/* Filled Polygon */}
            <polygon
              points={polygonPoints}
              fill="rgba(37, 99, 235, 0.22)"
              stroke="#2563eb"
              strokeWidth="2.5"
              className="transition-all duration-500 ease-out"
            />

            {/* Data Dots */}
            {axes.map((a, i) => {
              const { x, y } = getCoordinates(i, a.value);
              return (
                <g key={i}>
                  <circle
                    cx={x}
                    cy={y}
                    r="5"
                    fill="#2563eb"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="shadow-sm"
                  />
                  <text
                    x={x}
                    y={y - 9}
                    textAnchor="middle"
                    className="text-[11px] font-black fill-slate-800"
                  >
                    {a.value.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Axis Labels */}
            <text x={cx} y={cy - maxRadius - 16} textAnchor="middle" className="text-[11px] font-bold fill-blue-700">
              KHTN
            </text>
            <text x={cx + maxRadius + 20} y={cy + 4} textAnchor="start" className="text-[11px] font-bold fill-amber-600">
              KHXH
            </text>
            <text x={cx} y={cy + maxRadius + 20} textAnchor="middle" className="text-[11px] font-bold fill-purple-700">
              Thể chất
            </text>
            <text x={cx - maxRadius - 20} y={cy + 4} textAnchor="end" className="text-[11px] font-bold fill-emerald-600">
              Ngoại ngữ & Tin
            </text>
          </svg>
        </div>

        {/* Breakdown Metric Cards */}
        <div className="md:col-span-5 space-y-2.5">
          {axes.map((axis, i) => (
            <div
              key={i}
              className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition-colors flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: axis.color }} />
                  {axis.label}
                </div>
                <div className="text-[11px] text-slate-500 pl-4">{axis.sub}</div>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-slate-900 font-mono">
                  {axis.value.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">/10</span>
              </div>
            </div>
          ))}

          <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100/80 text-[11px] text-blue-800 flex items-start gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              Học sinh duy trì thế mạnh vượt trội ở khối <strong>Khoa học Tự nhiên ({khtnAvg})</strong> và <strong>Ngoại ngữ ({nnThAvg})</strong>, rất thuận lợi cho việc xét tuyển đại học tổ hợp A00, A01 và D01.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
