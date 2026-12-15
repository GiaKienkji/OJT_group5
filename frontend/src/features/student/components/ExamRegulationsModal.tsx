import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ShieldAlert,
  CheckSquare,
  Square,
  Search,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Calculator,
  Info,
  Ban
} from 'lucide-react';
import { ExamRegulations } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface ExamRegulationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects?: string[];
  initialSubject?: string | null;
}

interface SubjectChecklistItem {
  id: string;
  title: string;
  description: string;
  isMandatory: boolean;
}

interface SubjectRegulationProfile {
  subjectName: string;
  examFormat: string;
  allowCalculator: boolean;
  allowedItems: string[];
  prohibitedSpecific: string[];
  subjectRules: string[];
  checklist: SubjectChecklistItem[];
}

const SUBJECT_REGULATIONS: Record<string, SubjectRegulationProfile> = {
  'Toán': {
    subjectName: 'Toán',
    examFormat: 'Trắc nghiệm & Tự luận (90 phút)',
    allowCalculator: true,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút bi (xanh hoặc đen, cùng 1 màu mực) & bút chì 2B + gôm sạch',
      'Thước kẻ, compa, êke không gắn chip điện tử',
      'Máy tính bỏ túi hợp chuẩn Bộ GD&ĐT (Casio fx-580VN X, fx-880BTG, Vinacal...)'
    ],
    prohibitedSpecific: [
      'Bảng công thức, giấy nháp mang từ nhà vào',
      'Máy tính có chức năng soạn thảo văn bản, thẻ nhớ hoặc kết nối không dây',
      'Bút đỏ, bút xóa hóa học'
    ],
    subjectRules: [
      'Kiểm tra kỹ mã đề và số trang trước khi tô phiếu trả lời trắc nghiệm.',
      'Phần tự luận: có thể vẽ hình bằng bút chì nhưng chữ ký hiệu và lời giải phải viết bằng 1 màu mực thống nhất.',
      'Chỉ sử dụng giấy nháp có chữ ký của Cán bộ coi thi.'
    ],
    checklist: [
      { id: 'toan-id', title: 'Thẻ học sinh / CCCD', description: 'Xuất trình khi gọi tên vào phòng thi', isMandatory: true },
      { id: 'toan-pen', title: '2 bút bi cùng màu mực (xanh/đen)', description: 'Dùng làm bài tự luận và ghi thông tin', isMandatory: true },
      { id: 'toan-pencil', title: 'Bút chì 2B & Gôm tẩy sạch', description: 'Tô đậm, đều ô đáp án trắc nghiệm & vẽ hình', isMandatory: true },
      { id: 'toan-calc', title: 'Máy tính bỏ túi hợp chuẩn', description: 'Kiểm tra pin trước ngày thi (Casio fx-580VN X, fx-880BTG...)', isMandatory: true },
      { id: 'toan-geo', title: 'Thước kẻ, Compa, Êke', description: 'Phục vụ vẽ hình không gian và đồ thị', isMandatory: false }
    ]
  },
  'Ngữ văn': {
    subjectName: 'Ngữ văn',
    examFormat: 'Tự luận 100% (90 – 120 phút)',
    allowCalculator: false,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Tối thiểu 2 bút bi cùng màu mực (xanh hoặc đen)',
      'Thước kẻ thông thường'
    ],
    prohibitedSpecific: [
      'KHÔNG được mang máy tính bỏ túi vào phòng thi Ngữ văn',
      'Không mang sách giáo khoa, tập bài soạn hoặc tài liệu văn mẫu',
      'Không dùng bút chì, bút đỏ, bút dạ quang hoặc bút xóa trong bài làm'
    ],
    subjectRules: [
      'Chỉ sử dụng một màu mực xuyên suốt toàn bộ bài thi; không đánh dấu hay ký hiệu riêng vào giấy thi.',
      'Trình bày rõ ràng 2 phần: Đọc hiểu và Làm văn; ghi rõ số tờ giấy thi trước khi nộp.',
      'Hết 2/3 thời gian làm bài mới được phép nộp bài và ra khỏi phòng (nếu quy chế kỳ thi cho phép).'
    ],
    checklist: [
      { id: 'van-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc xuất trình trước khi vào phòng', isMandatory: true },
      { id: 'van-pen', title: '2–3 cây bút bi cùng màu mực', description: 'Dự phòng hết mực khi viết bài nghị luận dài', isMandatory: true },
      { id: 'van-ruler', title: 'Thước kẻ nhựa trong', description: 'Gạch chân đề mục, kẻ hết bài gọn gàng', isMandatory: false },
      { id: 'van-watch', title: 'Đồng hồ kim cơ học', description: 'Canh thời gian giữa phần Đọc hiểu và Làm văn (cấm đồng hồ thông minh)', isMandatory: false }
    ]
  },
  'Tiếng Anh': {
    subjectName: 'Tiếng Anh',
    examFormat: 'Trắc nghiệm & Nghe hiểu (60 phút)',
    allowCalculator: false,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B (tối thiểu 2 cây) & gôm tẩy sạch',
      'Bút bi xanh/đen để ghi họ tên, SBD, mã đề'
    ],
    prohibitedSpecific: [
      'KHÔNG được mang máy tính bỏ túi',
      'KHÔNG được mang từ điển (cả từ điển giấy lẫn kim từ điển điện tử)',
      'Cấm tuyệt đối tai nghe có dây/Bluetooth hoặc thiết bị thu phát'
    ],
    subjectRules: [
      'Có mặt sớm 15 phút để ổn định chỗ ngồi và kiểm tra âm thanh loa trước phần Nghe hiểu (Listening).',
      'File nghe chỉ phát đúng 2 lần theo quy chuẩn; giữ tuyệt đối im lặng trong suốt phần Nghe.',
      'Tô kín ô đáp án trên phiếu trắc nghiệm, không làm nhàu hoặc gấp mép phiếu.'
    ],
    checklist: [
      { id: 'anh-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc xuất trình cho giám thị', isMandatory: true },
      { id: 'anh-pencil', title: '2 bút chì 2B & gôm tẩy sạch', description: 'Tô phiếu trắc nghiệm nhanh, không làm rách giấy', isMandatory: true },
      { id: 'anh-pen', title: 'Bút bi xanh/đen', description: 'Ghi thông tin thí sinh và làm phần tự luận (nếu có)', isMandatory: true }
    ]
  },
  'Vật lý': {
    subjectName: 'Vật lý',
    examFormat: 'Trắc nghiệm 40 câu (50 – 60 phút)',
    allowCalculator: true,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B, gôm tẩy, bút bi xanh/đen',
      'Thước kẻ vẽ giản đồ vectơ',
      'Máy tính bỏ túi hợp chuẩn Bộ GD&ĐT'
    ],
    prohibitedSpecific: [
      'Bảng hằng số vật lý hoặc công thức viết tay mang từ ngoài vào',
      'Máy tính lập trình được hoặc có thẻ nhớ'
    ],
    subjectRules: [
      'Các hằng số vật lý (g, c, h, e...) được quy ước ngay trong đề thi — không tự ý lấy giá trị khác.',
      'Chú ý đổi đơn vị về chuẩn SI trước khi tính toán và làm tròn đúng chữ số đề yêu cầu.',
      'Kiểm tra khớp mã đề trên đề thi và phiếu trả lời trắc nghiệm.'
    ],
    checklist: [
      { id: 'ly-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc mang theo', isMandatory: true },
      { id: 'ly-pencil', title: 'Bút chì 2B & gôm tẩy', description: 'Dùng tô phiếu trả lời trắc nghiệm', isMandatory: true },
      { id: 'ly-calc', title: 'Máy tính bỏ túi hợp chuẩn', description: 'Chuyển chế độ Rad/Deg đúng khi tính dao động, sóng', isMandatory: true },
      { id: 'ly-ruler', title: 'Thước kẻ & bút bi', description: 'Vẽ giản đồ vectơ trên giấy nháp', isMandatory: false }
    ]
  },
  'Hóa học': {
    subjectName: 'Hóa học',
    examFormat: 'Trắc nghiệm 40 câu (50 – 60 phút)',
    allowCalculator: true,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B, gôm tẩy, bút bi xanh/đen',
      'Máy tính bỏ túi hợp chuẩn Bộ GD&ĐT',
      'Bảng tuần hoàn các nguyên tố hóa học (bản in chuẩn, không ghi chú thêm — nếu giám thị cho phép)'
    ],
    prohibitedSpecific: [
      'Bảng tính tan, dãy điện hóa hoặc sơ đồ phản ứng tự chép tay',
      'Bảng tuần hoàn có viết chữ/công thức bổ sung bên lề'
    ],
    subjectRules: [
      'Nguyên tử khối các nguyên tố được cung cấp sẵn ở đầu đề thi.',
      'Giám thị sẽ kiểm tra Bảng tuần hoàn trước khi phát đề (nếu được phép sử dụng).',
      'Không mang tài liệu hoặc viết công thức lên mặt bàn, thước kẻ.'
    ],
    checklist: [
      { id: 'hoa-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc mang theo', isMandatory: true },
      { id: 'hoa-pencil', title: 'Bút chì 2B & gôm tẩy', description: 'Tô phiếu trắc nghiệm', isMandatory: true },
      { id: 'hoa-calc', title: 'Máy tính bỏ túi hợp chuẩn', description: 'Giải hệ phương trình bảo toàn mol, khối lượng', isMandatory: true },
      { id: 'hoa-table', title: 'Bảng tuần hoàn sạch (nếu kỳ thi cho phép)', description: 'Tuyệt đối không viết thêm ghi chú', isMandatory: false }
    ]
  },
  'Sinh học': {
    subjectName: 'Sinh học',
    examFormat: 'Trắc nghiệm 40 câu (50 – 60 phút)',
    allowCalculator: true,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B, gôm tẩy, bút bi xanh/đen',
      'Máy tính bỏ túi hợp chuẩn (tính toán di truyền, xác suất, số nucleotit)'
    ],
    prohibitedSpecific: [
      'Bảng mã di truyền, sơ đồ phả hệ hoặc tài liệu in mang từ ngoài vào',
      'Máy tính có lưu trữ văn bản'
    ],
    subjectRules: [
      'Đọc kỹ câu hỏi đếm số phát biểu đúng/sai trước khi tô đáp án.',
      'Mọi phép tính nháp chỉ được thực hiện trên giấy nháp có chữ ký giám thị.'
    ],
    checklist: [
      { id: 'sinh-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc mang theo', isMandatory: true },
      { id: 'sinh-pencil', title: 'Bút chì 2B & gôm tẩy', description: 'Tô phiếu trắc nghiệm', isMandatory: true },
      { id: 'sinh-calc', title: 'Máy tính bỏ túi hợp chuẩn', description: 'Tính xác suất di truyền & cấu trúc ADN', isMandatory: true }
    ]
  },
  'Lịch sử': {
    subjectName: 'Lịch sử',
    examFormat: 'Trắc nghiệm 40 câu (45 – 50 phút)',
    allowCalculator: false,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B, gôm tẩy sạch',
      'Bút bi xanh/đen để điền thông tin thí sinh'
    ],
    prohibitedSpecific: [
      'KHÔNG được mang máy tính bỏ túi vào phòng thi Lịch sử',
      'Không mang bảng niên biểu, lược đồ hay tài liệu tóm tắt sự kiện'
    ],
    subjectRules: [
      'Tô đáp án rõ ràng, tẩy sạch hoàn toàn nếu đổi lựa chọn để máy chấm không đọc nhầm.',
      'Kiểm tra kỹ SBD và mã đề trước khi hết giờ.'
    ],
    checklist: [
      { id: 'su-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc xuất trình', isMandatory: true },
      { id: 'su-pencil', title: 'Bút chì 2B & gôm tẩy sạch', description: 'Tô phiếu trả lời trắc nghiệm', isMandatory: true },
      { id: 'su-pen', title: 'Bút bi xanh/đen', description: 'Ghi thông tin trên phiếu thi', isMandatory: true }
    ]
  },
  'Địa lý': {
    subjectName: 'Địa lý',
    examFormat: 'Trắc nghiệm & Kỹ năng Atlat (45 – 50 phút)',
    allowCalculator: true,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút chì 2B, gôm tẩy, bút bi, thước kẻ',
      'Máy tính bỏ túi hợp chuẩn (tính mật độ, cơ cấu, tốc độ tăng trưởng)',
      'Atlat Địa lý Việt Nam (bản in chính thống NXB Giáo dục, KHÔNG viết vẽ hay dán giấy thêm)'
    ],
    prohibitedSpecific: [
      'Atlat Địa lý có ghi chú chữ viết tay, gạch chân công thức hoặc dán giấy nhớ bên trong (sẽ bị thu giữ và lập biên bản)',
      'Tài liệu số liệu thống kê mang từ ngoài vào'
    ],
    subjectRules: [
      'Bắt buộc xuất trình cuốn Atlat Địa lý cho Cán bộ coi thi kiểm tra trước giờ phát đề.',
      'Không trao đổi, mượn Atlat của thí sinh khác trong phòng thi.'
    ],
    checklist: [
      { id: 'dia-id', title: 'Thẻ học sinh / CCCD', description: 'Bắt buộc xuất trình', isMandatory: true },
      { id: 'dia-atlat', title: 'Atlat Địa lý Việt Nam (sạch)', description: 'Bản NXB Giáo dục, không ghi chép thêm bất kỳ chữ nào', isMandatory: true },
      { id: 'dia-calc', title: 'Máy tính bỏ túi hợp chuẩn', description: 'Tính tỷ trọng, tốc độ tăng trưởng, GDP bình quân', isMandatory: true },
      { id: 'dia-pencil', title: 'Bút chì 2B, gôm tẩy & thước kẻ', description: 'Tô phiếu trắc nghiệm và đo tỷ lệ bản đồ', isMandatory: true }
    ]
  },
  'Tin học': {
    subjectName: 'Tin học',
    examFormat: 'Thực hành trên máy tính – Phòng Lab (45 phút)',
    allowCalculator: false,
    allowedItems: [
      'Thẻ học sinh hoặc CCCD',
      'Bút bi để ký danh sách dự thi và viết nháp thuật toán trên giấy giám thị phát'
    ],
    prohibitedSpecific: [
      'CẤM TUYỆT ĐỐI USB, ổ cứng di động, thẻ nhớ, dây cáp dữ liệu và điện thoại',
      'Cấm mở trình duyệt Internet, công cụ AI, hoặc trao đổi file qua mạng LAN',
      'Không tự ý cài đặt phần mềm hoặc thay đổi cấu hình máy phòng Lab'
    ],
    subjectRules: [
      'Kiểm tra bàn phím, chuột và phần mềm lập trình (Python/C++) trong 5 phút đầu; báo ngay giám thị nếu máy lỗi.',
      'Lưu bài (Ctrl+S) thường xuyên đúng tên file và đúng thư mục theo Số báo danh quy định.',
      'Kết thúc giờ thi, giữ nguyên màn hình và chỉ rời phòng sau khi Giám thị xác nhận đã thu đủ file bài làm.'
    ],
    checklist: [
      { id: 'tin-id', title: 'Thẻ học sinh / CCCD', description: 'Đối chiếu danh sách phòng máy', isMandatory: true },
      { id: 'tin-pen', title: 'Bút bi xanh/đen', description: 'Ký xác nhận biên bản thu bài & nháp thuật toán', isMandatory: true },
      { id: 'tin-nousb', title: 'Kiểm tra túi áo/balo không có USB/điện thoại', description: 'Để toàn bộ thiết bị lưu trữ tại khu vực quy định ngoài phòng Lab', isMandatory: true }
    ]
  },
  'GDTC': {
    subjectName: 'GDTC',
    examFormat: 'Thực hành thể lực tại Sân trường / Nhà đa năng (45 phút)',
    allowCalculator: false,
    allowedItems: [
      'Thẻ học sinh (hoặc báo danh trực tiếp với giáo viên bộ môn)',
      'Đồng phục thể dục nhà trường gọn gàng',
      'Giày thể thao buộc dây chắc chắn, độ bám tốt',
      'Nước uống cá nhân và khăn thấm mồ hôi'
    ],
    prohibitedSpecific: [
      'KHÔNG đi dép lê, sandal quai lỏng hoặc giày cao gót khi kiểm tra thể lực',
      'Không mặc quần jean, váy hoặc trang phục gây vướng víu',
      'Không đeo trang sức sắc nhọn dễ gây chấn thương khi vận động'
    ],
    subjectRules: [
      'Thực hiện khởi động kỹ các khớp tối thiểu 10 phút trước khi vào lượt kiểm tra.',
      'Nếu đang gặp vấn đề sức khỏe, chấn thương hoặc vừa ốm dậy, phải báo ngay cho giáo viên trước giờ thi để xem xét hoãn/miễn kiểm tra.',
      'Tuân thủ hiệu lệnh còi và làn chạy/khu vực kiểm tra để đảm bảo an toàn.'
    ],
    checklist: [
      { id: 'gdtc-uniform', title: 'Đồng phục thể dục trường', description: 'Thoáng mát, đúng quy định', isMandatory: true },
      { id: 'gdtc-shoes', title: 'Giày thể thao buộc dây', description: 'Đảm bảo an toàn khi chạy bền / bật xa', isMandatory: true },
      { id: 'gdtc-water', title: 'Nước uống cá nhân', description: 'Bổ sung nước sau khi hoàn thành bài kiểm tra', isMandatory: false }
    ]
  }
};

const DEFAULT_SUBJECT_ORDER = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lý', 'Hóa học', 'Sinh học', 'Lịch sử', 'Địa lý', 'Tin học', 'GDTC'];

const CHECKLIST_STORAGE_KEY = 'soms_student_exam_checklist_v2';

export const ExamRegulationsModal: React.FC<ExamRegulationsModalProps> = ({
  isOpen,
  onClose,
  subjects,
  initialSubject
}) => {
  const availableSubjects = useMemo(() => {
    const raw = subjects && subjects.length > 0 ? subjects : DEFAULT_SUBJECT_ORDER;
    const unique: string[] = [];
    for (const s of raw) {
      if (SUBJECT_REGULATIONS[s] && !unique.includes(s)) unique.push(s);
    }
    return unique.length > 0 ? unique : DEFAULT_SUBJECT_ORDER;
  }, [subjects]);

  const [selectedSubject, setSelectedSubject] = useState<string>(availableSubjects[0] || 'Toán');
  const [activeTab, setActiveTab] = useState<'regulations' | 'checklist' | 'calculators'>('regulations');
  const [regulations, setRegulations] = useState<ExamRegulations | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [checkedItemIds, setCheckedItemIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });
  const [calcSearch, setCalcSearch] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (initialSubject && SUBJECT_REGULATIONS[initialSubject]) {
        setSelectedSubject(initialSubject);
      } else if (!availableSubjects.includes(selectedSubject)) {
        setSelectedSubject(availableSubjects[0] || 'Toán');
      }
      void loadRegulations();
    }
  }, [isOpen, initialSubject, availableSubjects]);

  const loadRegulations = async () => {
    try {
      setIsLoading(true);
      const data = await studentApi.getExamRegulations();
      setRegulations(data);
    } catch (err) {
      console.error('Failed to load exam regulations', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCheck = (id: string) => {
    setCheckedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  if (!isOpen) return null;

  const subjectProfile = SUBJECT_REGULATIONS[selectedSubject] || SUBJECT_REGULATIONS['Toán'];
  const checklistItems = subjectProfile.checklist;
  const completedCount = checklistItems.filter(item => checkedItemIds.has(item.id)).length;
  const totalCount = checklistItems.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredCalculators = (regulations?.approvedCalculators || []).filter(c =>
    c.toLowerCase().includes(calcSearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-50/60 to-orange-50/40 dark:from-amber-950/20 dark:to-orange-950/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                Quy Chế Thi Theo Môn: <span className="text-amber-700 dark:text-amber-300">{subjectProfile.subjectName}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200">
                  {subjectProfile.examFormat}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chọn từng môn bên dưới để xem vật dụng được mang, quy định cấm riêng và checklist chuẩn bị
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subject Selector Bar */}
        <div className="px-6 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-400 uppercase mr-1">Chọn môn:</span>
          {availableSubjects.map(subj => {
            const active = subj === selectedSubject;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-400 hover:text-slate-900'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 px-6 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('regulations')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'regulations'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Quy chế môn {subjectProfile.subjectName}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'checklist'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Checklist mang đồ ({completedCount}/{totalCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calculators')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'calculators'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>
              Máy tính bỏ túi{' '}
              {subjectProfile.allowCalculator ? '(Được phép)' : '(Không được mang)'}
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {isLoading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
              <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
            </div>
          ) : (
            <>
              {/* TAB 1: QUY CHẾ RIÊNG THEO MÔN */}
              {activeTab === 'regulations' && (
                <div className="space-y-4">
                  {/* Allowed for this subject */}
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60">
                    <h3 className="text-xs font-black text-emerald-900 flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      VẬT DỤNG ĐƯỢC PHÉP MANG VÀO PHÒNG THI MÔN {subjectProfile.subjectName.toUpperCase()}
                    </h3>
                    <ul className="space-y-1.5 text-xs text-emerald-950">
                      {subjectProfile.allowedItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Prohibited specifically for this subject */}
                  <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30">
                    <h3 className="text-xs font-black text-rose-800 dark:text-rose-300 flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      QUY ĐỊNH CẤM RIÊNG MÔN {subjectProfile.subjectName.toUpperCase()} &amp; VẬT DỤNG CẤM CHUNG
                    </h3>
                    <ul className="space-y-1.5 text-xs text-rose-900 dark:text-rose-200">
                      {subjectProfile.prohibitedSpecific.map((p, idx) => (
                        <li key={`sp-${idx}`} className="flex items-start gap-2 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0"></span>
                          <span>{p}</span>
                        </li>
                      ))}
                      {(regulations?.prohibitedItems || []).slice(0, 3).map((p, idx) => (
                        <li key={`gen-${idx}`} className="flex items-start gap-2 font-medium text-rose-800/90">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0"></span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Subject-specific exam instructions */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-2.5">
                      <Info className="w-4 h-4 text-blue-500" />
                      Lưu ý riêng khi làm bài môn {subjectProfile.subjectName}:
                    </h3>
                    <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                      {subjectProfile.subjectRules.map((rule, idx) => (
                        <li key={idx} className="pl-1 font-medium">
                          {rule}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {/* TAB 2: CHECKLIST MANG ĐỒ THEO MÔN */}
              {activeTab === 'checklist' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Chuẩn bị đồ dự thi môn {subjectProfile.subjectName}:
                      </span>
                      <span className="font-extrabold text-amber-600 dark:text-amber-400">
                        {completedCount} / {totalCount} vật dụng ({progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-amber-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    {progressPercent === 100 && (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đã chuẩn bị đầy đủ vật dụng cho môn {subjectProfile.subjectName}!</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {checklistItems.map(item => {
                      const isChecked = checkedItemIds.has(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => toggleCheck(item.id)}
                          className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                            isChecked
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            className="mt-0.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-sm font-bold ${
                                  isChecked
                                    ? 'line-through text-slate-400 dark:text-slate-500'
                                    : 'text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {item.title}
                              </span>
                              {item.isMandatory && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                  Bắt buộc
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: TRA CỨU MÁY TÍNH BỎ TÚI */}
              {activeTab === 'calculators' && (
                <div className="space-y-4">
                  {!subjectProfile.allowCalculator ? (
                    <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900 flex items-start gap-3">
                      <Ban className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div className="text-xs space-y-1">
                        <div className="font-black text-sm">
                          Môn {subjectProfile.subjectName} KHÔNG được phép mang máy tính bỏ túi
                        </div>
                        <p className="text-rose-800 leading-relaxed">
                          Thí sinh chỉ được mang máy tính bỏ túi hợp chuẩn vào các môn: <strong>Toán, Vật lý, Hóa học, Sinh học, Địa lý</strong>. Vui lòng để máy tính ở ngoài phòng thi đối với môn {subjectProfile.subjectName}.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Môn {subjectProfile.subjectName} ĐƯỢC PHÉP mang 01 máy tính bỏ túi hợp chuẩn (không có chức năng soạn thảo văn bản &amp; không có thẻ nhớ).</span>
                      </div>

                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={calcSearch}
                          onChange={e => setCalcSearch(e.target.value)}
                          placeholder="Tra cứu tên dòng máy (VD: 580VN X, 880BTG, Vinacal...)"
                          className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {filteredCalculators.map((calc, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                          >
                            <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                            <span>{calc}</span>
                          </div>
                        ))}
                        {filteredCalculators.length === 0 && (
                          <div className="col-span-2 text-center py-6 text-xs text-slate-400">
                            Không tìm thấy dòng máy phù hợp với "{calcSearch}".
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs">
          <span className="text-slate-500">
            {regulations?.circularRef || 'Quy chế kiểm tra đánh giá định kỳ THPT'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-xl transition-colors cursor-pointer"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
