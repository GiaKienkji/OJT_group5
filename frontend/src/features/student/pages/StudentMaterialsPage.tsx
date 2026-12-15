import React, { useState, useMemo, useEffect } from 'react';
import {
  Library,
  Search,
  Bookmark,
  BookmarkCheck,
  FileText,
  Presentation,
  FileSpreadsheet,
  Video,
  Download,
  Eye,
  X,
  Printer,
  BookOpen,
  User,
  Calendar
} from 'lucide-react';
import { studentToast } from '../components/StudentFeedbackHost';

type MaterialType = 'slide' | 'worksheet' | 'outline' | 'past_exam' | 'video';

interface StudyMaterial {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  type: MaterialType;
  teacherName: string;
  updatedAt: string;
  fileSize: string;
  summary: string;
  keyPoints: string[];
  url?: string;
}

const STUDY_MATERIALS: StudyMaterial[] = [
  {
    id: 'mat-01',
    title: 'Slide Bài giảng: Đạo hàm, Tiếp tuyến và Ý nghĩa hình học',
    subject: 'Toán',
    chapter: 'Chương 3 – Giải tích 11',
    type: 'slide',
    teacherName: 'Thầy Trần Quốc Huy',
    updatedAt: '05/12/2026',
    fileSize: '3.2 MB',
    summary: 'Tổng hợp định nghĩa đạo hàm, bảng công thức đạo hàm cơ bản, đạo hàm hàm hợp và 5 dạng bài viết phương trình tiếp tuyến trọng tâm.',
    keyPoints: [
      'Quy tắc tính đạo hàm tổng, hiệu, tích, thương và hàm hợp f(u(x)).',
      'Phương trình tiếp tuyến tại điểm M(x0, y0) và tiếp tuyến biết hệ số góc k.',
      '12 ví dụ minh họa có lời giải chi tiết từ cơ bản đến vận dụng cao.'
    ]
  },
  {
    id: 'mat-02',
    title: 'Đề cương ôn tập Học kỳ I môn Toán (kèm đáp án)',
    subject: 'Toán',
    chapter: 'Ôn tập HK I',
    type: 'outline',
    teacherName: 'Tổ Toán – Tin',
    updatedAt: '02/12/2026',
    fileSize: '1.8 MB',
    summary: 'Bộ đề cương chính thức gồm 60 câu trắc nghiệm và 15 bài tự luận phủ toàn bộ kiến thức lượng giác, dãy số, giới hạn và hình không gian.',
    keyPoints: [
      'Phần A: Hàm số lượng giác & Phương trình lượng giác cơ bản.',
      'Phần B: Cấp số cộng, cấp số nhân và Giới hạn dãy số – hàm số.',
      'Phần C: Quan hệ song song trong không gian & thiết diện.'
    ]
  },
  {
    id: 'mat-03',
    title: 'Tuyển tập 10 Đề thi Cuối kỳ I môn Ngữ văn (2023–2025)',
    subject: 'Ngữ văn',
    chapter: 'Luyện đề tổng hợp',
    type: 'past_exam',
    teacherName: 'Cô Lê Thị Mai',
    updatedAt: '01/12/2026',
    fileSize: '2.4 MB',
    summary: 'Tổng hợp 10 đề kiểm tra cuối kỳ các năm gần nhất theo cấu trúc Đọc hiểu (4 điểm) + Nghị luận xã hội & Văn học (6 điểm) kèm barem chấm.',
    keyPoints: [
      'Hướng dẫn cách trả lời câu hỏi Đọc hiểu ngắn gọn, đúng trọng tâm.',
      'Dàn ý chi tiết các tác phẩm trọng tâm học kỳ I.',
      'Phân tích các lỗi diễn đạt học sinh thường mắc phải.'
    ]
  },
  {
    id: 'mat-04',
    title: 'Phiếu bài tập Grammar & Vocabulary Unit 4–6 (Global Success)',
    subject: 'Tiếng Anh',
    chapter: 'Unit 4 – Unit 6',
    type: 'worksheet',
    teacherName: 'Cô Phạm Minh Thư',
    updatedAt: '06/12/2026',
    fileSize: '950 KB',
    summary: 'Hệ thống bài tập luyện tập Gerunds, Participle clauses, Modal verbs và từ vựng chủ đề ASEAN & Global Warming.',
    keyPoints: [
      'Bảng tổng hợp 80 từ vựng và cụm từ (collocations) dễ gặp trong bài thi.',
      '50 câu trắc nghiệm ngữ pháp chọn lọc có giải thích.',
      '2 bài đọc hiểu chuẩn form đề minh họa THPT.'
    ]
  },
  {
    id: 'mat-05',
    title: 'Video thí nghiệm & Bài giảng: Giao thoa sóng và Sóng dừng',
    subject: 'Vật lý',
    chapter: 'Chương 2 – Sóng cơ',
    type: 'video',
    teacherName: 'Thầy Nguyễn Văn An',
    updatedAt: '04/12/2026',
    fileSize: 'Video 28 phút',
    summary: 'Trực quan hóa hiện tượng giao thoa hai nguồn kết hợp, điều kiện cực đại/cực tiểu và cách xác định số bụng, số nút sóng dừng trên dây.',
    keyPoints: [
      'Thí nghiệm mô phỏng trực quan vân giao thoa trên mặt nước.',
      'Công thức giải nhanh số điểm dao động cực đại trên đoạn thẳng nối 2 nguồn.',
      'Phân biệt sóng dừng 2 đầu cố định và 1 đầu cố định – 1 đầu tự do.'
    ]
  },
  {
    id: 'mat-06',
    title: 'Sơ đồ tư duy & Phản ứng đặc trưng Hiđrocacbon (Ankan – Anken – Ankin)',
    subject: 'Hóa học',
    chapter: 'Hóa học Hữu cơ',
    type: 'outline',
    teacherName: 'Cô Vũ Ngọc Hà',
    updatedAt: '03/12/2026',
    fileSize: '1.5 MB',
    summary: 'Tóm tắt ngắn gọn tính chất hóa học, điều chế và phương pháp nhận biết các hiđrocacbon mạch hở bằng thuốc thử đặc trưng.',
    keyPoints: [
      'Quy tắc cộng Maccopnhicop cho anken bất đối xứng.',
      'Phản ứng thế nguyên tử H linh động ở Ankin-1 với AgNO3/NH3.',
      'Bài tập mẫu bảo toàn liên kết pi và đốt cháy hỗn hợp hiđrocacbon.'
    ]
  },
  {
    id: 'mat-07',
    title: 'Slide Thực hành Python: Cấu trúc dữ liệu Danh sách & Xử lý tệp',
    subject: 'Tin học',
    chapter: 'Chủ đề F – Lập trình Python',
    type: 'slide',
    teacherName: 'Cô Đặng Thu Trang',
    updatedAt: '07/12/2026',
    fileSize: '2.1 MB',
    summary: 'Hướng dẫn thao tác list comprehension, đọc/ghi file UTF-8 và xây dựng hàm sắp xếp, tìm kiếm trong Python 3.',
    keyPoints: [
      'Thao tác mở tệp an toàn với khối lệnh with open(..., encoding="utf-8").',
      'Kỹ thuật tách dữ liệu CSV và thống kê theo điều kiện.',
      'Bộ 10 bài tập thực hành có test case mẫu.'
    ]
  }
];

const TYPE_META: Record<MaterialType, { label: string; badgeCls: string; icon: React.ComponentType<{ className?: string }> }> = {
  slide: { label: 'Slide bài giảng', badgeCls: 'bg-blue-50 text-blue-700 border-blue-200', icon: Presentation },
  worksheet: { label: 'Phiếu bài tập', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: FileSpreadsheet },
  outline: { label: 'Đề cương ôn tập', badgeCls: 'bg-amber-50 text-amber-700 border-amber-200', icon: FileText },
  past_exam: { label: 'Đề thi các năm', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200', icon: BookOpen },
  video: { label: 'Video bài giảng', badgeCls: 'bg-purple-50 text-purple-700 border-purple-200', icon: Video }
};

const BOOKMARK_KEY = 'soms_student_material_bookmarks';

export const StudentMaterialsPage: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      return raw ? JSON.parse(raw) : ['mat-02'];
    } catch {
      return [];
    }
  });
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedType, setSelectedType] = useState<'all' | MaterialType | 'bookmarked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<StudyMaterial | null>(null);
  const [remoteMaterials, setRemoteMaterials] = useState<StudyMaterial[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('soms_access_token');
    const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
    fetch(`${apiBase}/campus/materials`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((rows: StudyMaterial[] | null) => {
        if (Array.isArray(rows)) setRemoteMaterials(rows);
      })
      .catch(() => {});
  }, []);

  const allMaterials = useMemo(() => [...remoteMaterials, ...STUDY_MATERIALS], [remoteMaterials]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  const subjects = useMemo(() => Array.from(new Set(allMaterials.map((m) => m.subject))), [allMaterials]);

  const filtered = useMemo(() => {
    return allMaterials.filter((m) => {
      if (selectedSubject !== 'all' && m.subject !== selectedSubject) return false;
      if (selectedType === 'bookmarked' && !bookmarks.includes(m.id)) return false;
      if (selectedType !== 'all' && selectedType !== 'bookmarked' && m.type !== selectedType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.chapter.toLowerCase().includes(q) ||
          m.teacherName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allMaterials, selectedSubject, selectedType, searchQuery, bookmarks]);

  const toggleBookmark = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setBookmarks((prev) => {
      const exists = prev.includes(id);
      studentToast(exists ? 'Đã bỏ lưu tài liệu.' : 'Đã lưu tài liệu vào danh sách ôn tập!', 'info');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const handleDownloadSummary = (item: StudyMaterial) => {
    const content = [
      `TÀI LIỆU HỌC TẬP SOMS`,
      `==========================================`,
      `Tiêu đề: ${item.title}`,
      `Môn học: ${item.subject} | Chương: ${item.chapter}`,
      `Giáo viên biên soạn: ${item.teacherName}`,
      `Ngày cập nhật: ${item.updatedAt}`,
      ``,
      `TÓM TẮT NỘI DUNG:`,
      item.summary,
      ``,
      `KIẾN THỨC TRỌNG TÂM:`,
      ...item.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`)
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.id}_${item.subject.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    studentToast('Đã tải xuống bản tóm tắt tài liệu!', 'success');
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-3xl p-6 sm:p-7 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center shrink-0">
            <Library className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Kho Tài liệu học tập &amp; Đề ôn tập</h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              Slide bài giảng, phiếu bài tập, đề cương và đề thi các năm được biên soạn theo từng môn học.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold bg-white/15 px-3.5 py-2 rounded-xl border border-white/20 self-start md:self-auto">
          <BookmarkCheck className="w-4 h-4 text-amber-300" />
          <span>Đã lưu: {bookmarks.length} tài liệu</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'slide', label: 'Slide bài giảng' },
            { id: 'outline', label: 'Đề cương' },
            { id: 'worksheet', label: 'Phiếu bài tập' },
            { id: 'past_exam', label: 'Đề thi các năm' },
            { id: 'video', label: 'Video' },
            { id: 'bookmarked', label: `Đã lưu (${bookmarks.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedType(t.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                selectedType === t.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="all">Tất cả môn học</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên tài liệu, chương học, giáo viên..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Materials Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-2">
          <Library className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Chưa tìm thấy tài liệu phù hợp</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const meta = TYPE_META[item.type];
            const Icon = meta.icon;
            const isSaved = bookmarks.includes(item.id);

            return (
              <div
                key={item.id}
                onClick={() => setPreviewItem(item)}
                className="bg-white rounded-2xl border border-slate-100 hover:border-emerald-300 p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${meta.badgeCls}`}>
                      <Icon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(item.id, e)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isSaved ? 'bg-amber-50 text-amber-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title={isSaved ? 'Bỏ lưu' : 'Lưu tài liệu'}
                    >
                      {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-emerald-700">{item.subject} • {item.chapter}</div>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-1 leading-snug">{item.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">{item.summary}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="truncate">
                    <span className="font-semibold text-slate-700">{item.teacherName}</span>
                    <span className="mx-1">•</span>
                    <span>{item.fileSize}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewItem(item);
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 cursor-pointer"
                      title="Xem nội dung"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadSummary(item);
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 cursor-pointer"
                      title="Tải tóm tắt"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                  {previewItem.subject} • {previewItem.chapter}
                </div>
                <h3 className="text-base font-black mt-0.5 leading-snug">{previewItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <User className="w-3.5 h-3.5 text-emerald-600" />
                  {previewItem.teacherName}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Cập nhật: {previewItem.updatedAt}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-bold">{previewItem.fileSize}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 leading-relaxed">
                <div className="font-bold text-slate-900 mb-1">Mô tả tài liệu</div>
                {previewItem.summary}
              </div>

              <div className="space-y-2">
                <div className="font-bold text-slate-900">Nội dung trọng tâm</div>
                <ul className="space-y-2">
                  {previewItem.keyPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In đề cương</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSummary(previewItem)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải tài liệu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
