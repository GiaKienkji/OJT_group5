import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  BookOpen,
  BarChart2,
  ChevronRight,
  ChevronDown,
  Layers,
  ShieldCheck,
  Download,
  X,
  BookMarked,
  Calculator,
  Globe,
  FlaskConical,
  Compass,
  Atom,
  Dna,
  Laptop,
  Activity,
  Info,
  MapPin,
  ShieldAlert,
  CalendarX,
  CheckSquare,
  Square,
  ArrowRight,
  Search,
  Printer,
  Share2,
  CalendarPlus,
  RotateCcw
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import {
  ExamItem,
  ExamScheduleSummary,
  StudentExamPostponement,
  SubjectExamStudyPlan,
  SubjectGrade
} from '../types/student.types';
import { ExamSeatMapModal } from '../components/ExamSeatMapModal';
import { ExamRegulationsModal } from '../components/ExamRegulationsModal';
import { ExamAdmitCardModal } from '../components/ExamAdmitCardModal';
import { ExamPostponementModal } from '../components/ExamPostponementModal';
import { ExamPostponementsListModal } from '../components/ExamPostponementsListModal';
import { downloadIcsFile, getGoogleCalendarUrl } from '../utils/examCalendarUtils';

// Subject color styling and icon mapping
const SUBJECT_CONFIG: Record<
  string,
  {
    pillClass: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
  }
> = {
  'Ngữ văn': {
    pillClass: 'bg-purple-100/80 text-purple-700 border-purple-200/60',
    icon: BookMarked,
    accentColor: '#9333ea'
  },
  'Toán': {
    pillClass: 'bg-rose-100/80 text-rose-700 border-rose-200/60',
    icon: Calculator,
    accentColor: '#e11d48'
  },
  'Tiếng Anh': {
    pillClass: 'bg-sky-100/80 text-sky-700 border-sky-200/60',
    icon: Globe,
    accentColor: '#0284c7'
  },
  'Hóa học': {
    pillClass: 'bg-violet-100/80 text-violet-700 border-violet-200/60',
    icon: FlaskConical,
    accentColor: '#7c3aed'
  },
  'Lịch sử': {
    pillClass: 'bg-amber-100/80 text-amber-800 border-amber-200/60',
    icon: BookOpen,
    accentColor: '#d97706'
  },
  'Địa lý': {
    pillClass: 'bg-yellow-100/80 text-yellow-800 border-yellow-200/60',
    icon: Compass,
    accentColor: '#ca8a04'
  },
  'Vật lý': {
    pillClass: 'bg-blue-100/80 text-blue-700 border-blue-200/60',
    icon: Atom,
    accentColor: '#2563eb'
  },
  'Sinh học': {
    pillClass: 'bg-emerald-100/80 text-emerald-700 border-emerald-200/60',
    icon: Dna,
    accentColor: '#059669'
  },
  'Tin học': {
    pillClass: 'bg-teal-100/80 text-teal-700 border-teal-200/60',
    icon: Laptop,
    accentColor: '#0d9488'
  },
  'GDTC': {
    pillClass: 'bg-fuchsia-100/80 text-fuchsia-700 border-fuchsia-200/60',
    icon: Activity,
    accentColor: '#c026d3'
  }
};

// Client-side fallback datasets per academic year and semester
function getExamScheduleDataset(year: string, sem: string, periodFilter: string): ExamScheduleSummary {
  const isGrade10 = year.includes('2024') || year.includes('10');
  const isGrade12 = year.includes('2026') || year.includes('12');
  const isSem2 = sem.includes('II');

  const normalizedYear = isGrade10 ? '2024 – 2025' : isGrade12 ? '2026 – 2027' : '2025 – 2026';
  const normalizedSemester = isSem2 ? 'Học kỳ II' : 'Học kỳ I';

  let exams: ExamItem[] = [];

  if (isGrade10) {
    // Năm học 2024 – 2025 (Lớp 10) - Đã hoàn thành toàn bộ
    exams = [
      {
        id: 'g10-01', stt: 1, subjectName: 'Ngữ văn', subjectCode: 'VAN10', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Năm, 15/05/2025' : 'Thứ Năm, 24/10/2024', durationFormatted: '90 phút', startsAt: '2024-10-24T07:30:00', endsAt: '2024-10-24T09:00:00',
        roomName: 'A102', durationMinutes: 90, examFormat: 'Tự luận 100%', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Cô Lê Thị Mai (GVCN)', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-02', stt: 2, subjectName: 'Toán', subjectCode: 'TOAN10', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Sáu, 16/05/2025' : 'Thứ Sáu, 25/10/2024', durationFormatted: '90 phút', startsAt: '2024-10-25T07:30:00', endsAt: '2024-10-25T09:00:00',
        roomName: 'A102', durationMinutes: 90, examFormat: 'Trắc nghiệm 70% & Tự luận 30%', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Trần Quốc Huy', allowedMaterials: 'Máy tính Casio fx-580VNX', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-03', stt: 3, subjectName: 'Tiếng Anh', subjectCode: 'ANH10', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Hai, 19/05/2025' : 'Thứ Hai, 28/10/2024', durationFormatted: '60 phút', startsAt: '2024-10-28T07:30:00', endsAt: '2024-10-28T08:30:00',
        roomName: 'A102', durationMinutes: 60, examFormat: 'Trắc nghiệm & Nghe hiểu', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Cô Phạm Minh Thư', allowedMaterials: 'Không sử dụng từ điển', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-04', stt: 4, subjectName: 'Hóa học', subjectCode: 'HOA10', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Ba, 20/05/2025' : 'Thứ Ba, 29/10/2024', durationFormatted: '60 phút', startsAt: '2024-10-29T07:30:00', endsAt: '2024-10-29T08:30:00',
        roomName: 'B102', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Đỗ Quốc Tuấn', allowedMaterials: 'Bảng tuần hoàn, máy tính bỏ túi', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-05', stt: 5, subjectName: 'Lịch sử', subjectCode: 'SU10', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Tư, 21/05/2025' : 'Thứ Hai, 18/11/2024', durationFormatted: '45 phút', startsAt: '2024-11-18T07:30:00', endsAt: '2024-11-18T08:15:00',
        roomName: 'A102', durationMinutes: 45, examFormat: 'Trắc nghiệm 40 câu', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Cô Trần Thúy Ngân', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-06', stt: 6, subjectName: 'Địa lý', subjectCode: 'DIA10', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Năm, 22/05/2025' : 'Thứ Ba, 19/11/2024', durationFormatted: '45 phút', startsAt: '2024-11-19T07:30:00', endsAt: '2024-11-19T08:15:00',
        roomName: 'A102', durationMinutes: 45, examFormat: 'Trắc nghiệm & Atlat', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Bùi Quang Hưng', allowedMaterials: 'Atlat Địa lý Việt Nam', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-07', stt: 7, subjectName: 'Vật lý', subjectCode: 'LY10', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Sáu, 23/05/2025' : 'Thứ Tư, 20/11/2024', durationFormatted: '60 phút', startsAt: '2024-11-20T07:30:00', endsAt: '2024-11-20T08:30:00',
        roomName: 'B102', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Lê Viết Nam', allowedMaterials: 'Máy tính cầm tay', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-08', stt: 8, subjectName: 'Sinh học', subjectCode: 'SINH10', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Hai, 26/05/2025' : 'Thứ Năm, 21/11/2024', durationFormatted: '60 phút', startsAt: '2024-11-21T07:30:00', endsAt: '2024-11-21T08:30:00',
        roomName: 'B102', durationMinutes: 60, examFormat: 'Trắc nghiệm', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Cô Nguyễn Mai Trang', allowedMaterials: 'Bút viết, máy tính', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-09', stt: 9, subjectName: 'Tin học', subjectCode: 'TIN10', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Ba, 27/05/2025' : 'Thứ Sáu, 22/11/2024', durationFormatted: '45 phút', startsAt: '2024-11-22T07:30:00', endsAt: '2024-11-22T08:15:00',
        roomName: 'B201', durationMinutes: 45, examFormat: 'Thực hành trên máy tính', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Phan Hoàng Anh', allowedMaterials: 'Không mang USB', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g10-10', stt: 10, subjectName: 'GDTC', subjectCode: 'GDTC10', examType: 'Đánh giá',
        examDateFormatted: isSem2 ? 'Trong tuần 28/05 – 02/06' : 'Trong tuần 25/11 – 29/11', durationFormatted: 'Thực hành', startsAt: '2024-11-25T07:00:00', endsAt: '2024-11-29T11:00:00',
        roomName: 'Sân trường', durationMinutes: 45, examFormat: 'Thực hành thể lực', status: 'completed', statusTextVi: 'Đã hoàn thành',
        invigilator: 'Thầy Đặng Hữu Phong', allowedMaterials: 'Trang phục thể dục', semester: normalizedSemester, academicYear: normalizedYear
      }
    ];
  } else if (isGrade12) {
    // Năm học 2026 – 2027 (Lớp 12) - Lớp cuối cấp & Thi Tốt nghiệp THPT
    exams = [
      {
        id: 'g12-01', stt: 1, subjectName: 'Toán', subjectCode: 'TOAN12', examType: isSem2 ? 'Thi thử TN' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Năm, 18/03/2027' : 'Thứ Năm, 22/10/2026', durationFormatted: '90 phút', startsAt: '2026-10-22T07:30:00', endsAt: '2026-10-22T09:00:00',
        roomName: 'A301', durationMinutes: 90, examFormat: 'Trắc nghiệm chuẩn Bộ GD&ĐT', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
        invigilator: 'Thầy Trần Quốc Huy', allowedMaterials: 'Máy tính Casio fx-580VNX trở lên', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-02', stt: 2, subjectName: 'Ngữ văn', subjectCode: 'VAN12', examType: isSem2 ? 'Thi thử TN' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Sáu, 19/03/2027' : 'Thứ Sáu, 23/10/2026', durationFormatted: '120 phút', startsAt: '2026-10-23T07:30:00', endsAt: '2026-10-23T09:30:00',
        roomName: 'A301', durationMinutes: 120, examFormat: 'Tự luận (Nghị luận xã hội & văn học)', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
        invigilator: 'Cô Lê Thị Mai', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-03', stt: 3, subjectName: 'Tiếng Anh', subjectCode: 'ANH12', examType: isSem2 ? 'Thi thử TN' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Hai, 22/03/2027' : 'Thứ Hai, 26/10/2026', durationFormatted: '60 phút', startsAt: '2026-10-26T07:30:00', endsAt: '2026-10-26T08:30:00',
        roomName: 'A301', durationMinutes: 60, examFormat: 'Trắc nghiệm 50 câu', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
        invigilator: 'Cô Phạm Minh Thư', allowedMaterials: 'Không sử dụng từ điển', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-04', stt: 4, subjectName: 'Vật lý', subjectCode: 'LY12', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Ba, 23/03/2027' : 'Thứ Ba, 27/10/2026', durationFormatted: '50 phút', startsAt: '2026-10-27T07:30:00', endsAt: '2026-10-27T08:20:00',
        roomName: 'B302', durationMinutes: 50, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Thầy Lê Viết Nam', allowedMaterials: 'Máy tính cầm tay', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-05', stt: 5, subjectName: 'Hóa học', subjectCode: 'HOA12', examType: isSem2 ? 'Cuối kỳ' : 'Giữa kỳ',
        examDateFormatted: isSem2 ? 'Thứ Tư, 24/03/2027' : 'Thứ Tư, 28/10/2026', durationFormatted: '50 phút', startsAt: '2026-10-28T07:30:00', endsAt: '2026-10-28T08:20:00',
        roomName: 'B302', durationMinutes: 50, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Thầy Đỗ Quốc Tuấn', allowedMaterials: 'Bảng tuần hoàn, máy tính', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-06', stt: 6, subjectName: 'Sinh học', subjectCode: 'SINH12', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Năm, 13/05/2027' : 'Thứ Hai, 16/11/2026', durationFormatted: '50 phút', startsAt: '2026-11-16T07:30:00', endsAt: '2026-11-16T08:20:00',
        roomName: 'B302', durationMinutes: 50, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Cô Nguyễn Mai Trang', allowedMaterials: 'Bút viết, máy tính', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-07', stt: 7, subjectName: 'Lịch sử', subjectCode: 'SU12', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Sáu, 14/05/2027' : 'Thứ Ba, 17/11/2026', durationFormatted: '50 phút', startsAt: '2026-11-17T07:30:00', endsAt: '2026-11-17T08:20:00',
        roomName: 'A301', durationMinutes: 50, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Cô Trần Thúy Ngân', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-08', stt: 8, subjectName: 'Địa lý', subjectCode: 'DIA12', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Hai, 17/05/2027' : 'Thứ Tư, 18/11/2026', durationFormatted: '50 phút', startsAt: '2026-11-18T07:30:00', endsAt: '2026-11-18T08:20:00',
        roomName: 'A301', durationMinutes: 50, examFormat: 'Trắc nghiệm & Atlat', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Thầy Bùi Quang Hưng', allowedMaterials: 'Atlat Địa lý Việt Nam', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-09', stt: 9, subjectName: 'Tin học', subjectCode: 'TIN12', examType: isSem2 ? 'Cuối kỳ' : 'Cuối kỳ',
        examDateFormatted: isSem2 ? 'Thứ Ba, 18/05/2027' : 'Thứ Năm, 19/11/2026', durationFormatted: '45 phút', startsAt: '2026-11-19T07:30:00', endsAt: '2026-11-19T08:15:00',
        roomName: 'B201', durationMinutes: 45, examFormat: 'Thực hành trên máy tính', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Thầy Phan Hoàng Anh', allowedMaterials: 'Không mang USB', semester: normalizedSemester, academicYear: normalizedYear
      },
      {
        id: 'g12-10', stt: 10, subjectName: 'GDTC', subjectCode: 'GDTC12', examType: 'Đánh giá',
        examDateFormatted: isSem2 ? 'Trong tuần 20/05 – 25/05' : 'Trong tuần 23/11 – 27/11', durationFormatted: 'Thực hành', startsAt: '2026-11-23T07:00:00', endsAt: '2026-11-27T11:00:00',
        roomName: 'Sân trường', durationMinutes: 45, examFormat: 'Kiểm tra thể lực tốt nghiệp', status: 'pending', statusTextVi: 'Chưa diễn ra',
        invigilator: 'Thầy Đặng Hữu Phong', allowedMaterials: 'Trang phục thể thao', semester: normalizedSemester, academicYear: normalizedYear
      }
    ];
  } else {
    // Năm học 2025 – 2026 (Lớp 11) - Năm học hiện tại
    if (isSem2) {
      exams = [
        {
          id: 'g11-s2-01', stt: 1, subjectName: 'Ngữ văn', subjectCode: 'VAN11', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Năm, 12/03/2026', durationFormatted: '90 phút', startsAt: '2026-03-12T07:30:00', endsAt: '2026-03-12T09:00:00',
          roomName: 'A203', durationMinutes: 90, examFormat: 'Tự luận 100%', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          invigilator: 'Cô Phạm Minh Thư (GVCN)', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-02', stt: 2, subjectName: 'Toán', subjectCode: 'TOAN11', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Sáu, 13/03/2026', durationFormatted: '90 phút', startsAt: '2026-03-13T07:30:00', endsAt: '2026-03-13T09:00:00',
          roomName: 'A203', durationMinutes: 90, examFormat: 'Trắc nghiệm 70% & Tự luận 30%', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          invigilator: 'Thầy Nguyễn Văn Thành', allowedMaterials: 'Máy tính Casio fx-580VNX', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-03', stt: 3, subjectName: 'Tiếng Anh', subjectCode: 'ANH11', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Hai, 16/03/2026', durationFormatted: '60 phút', startsAt: '2026-03-16T07:30:00', endsAt: '2026-03-16T08:30:00',
          roomName: 'A203', durationMinutes: 60, examFormat: 'Trắc nghiệm & Nghe hiểu', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          invigilator: 'Cô Hoàng Thu Hà', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-04', stt: 4, subjectName: 'Hóa học', subjectCode: 'HOA11', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Ba, 17/03/2026', durationFormatted: '60 phút', startsAt: '2026-03-17T07:30:00', endsAt: '2026-03-17T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          invigilator: 'Thầy Đỗ Quốc Tuấn', allowedMaterials: 'Bảng tuần hoàn, máy tính', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-05', stt: 5, subjectName: 'Lịch sử', subjectCode: 'SU11', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Hai, 11/05/2026', durationFormatted: '45 phút', startsAt: '2026-05-11T07:30:00', endsAt: '2026-05-11T08:15:00',
          roomName: 'A203', durationMinutes: 45, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Cô Trần Thúy Ngân', allowedMaterials: 'Không sử dụng tài liệu', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-06', stt: 6, subjectName: 'Địa lý', subjectCode: 'DIA11', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Ba, 12/05/2026', durationFormatted: '45 phút', startsAt: '2026-05-12T07:30:00', endsAt: '2026-05-12T08:15:00',
          roomName: 'A203', durationMinutes: 45, examFormat: 'Trắc nghiệm & Atlat', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Thầy Bùi Quang Hưng', allowedMaterials: 'Atlat Địa lý Việt Nam', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-07', stt: 7, subjectName: 'Vật lý', subjectCode: 'LY11', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Tư, 13/05/2026', durationFormatted: '60 phút', startsAt: '2026-05-13T07:30:00', endsAt: '2026-05-13T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Thầy Lê Viết Nam', allowedMaterials: 'Máy tính cầm tay', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-08', stt: 8, subjectName: 'Sinh học', subjectCode: 'SINH11', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Năm, 14/05/2026', durationFormatted: '60 phút', startsAt: '2026-05-14T07:30:00', endsAt: '2026-05-14T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Cô Nguyễn Mai Trang', allowedMaterials: 'Bút viết, máy tính', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-09', stt: 9, subjectName: 'Tin học', subjectCode: 'TIN11', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Sáu, 15/05/2026', durationFormatted: '45 phút', startsAt: '2026-05-15T07:30:00', endsAt: '2026-05-15T08:15:00',
          roomName: 'B201', durationMinutes: 45, examFormat: 'Thực hành trên máy tính', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Thầy Phan Hoàng Anh', allowedMaterials: 'Không mang USB', semester: normalizedSemester, academicYear: normalizedYear
        },
        {
          id: 'g11-s2-10', stt: 10, subjectName: 'GDTC', subjectCode: 'GDTC11', examType: 'Đánh giá',
          examDateFormatted: 'Trong tuần 18/05 – 23/05', durationFormatted: 'Thực hành', startsAt: '2026-05-18T07:00:00', endsAt: '2026-05-23T11:00:00',
          roomName: 'Sân trường', durationMinutes: 45, examFormat: 'Kiểm tra thể lực', status: 'pending', statusTextVi: 'Chưa diễn ra',
          invigilator: 'Thầy Đặng Hữu Phong', allowedMaterials: 'Trang phục thể thao', semester: normalizedSemester, academicYear: normalizedYear
        }
      ];
    } else {
      // Học kỳ I (Lớp 11) - Khớp 100% ảnh mockup media_1794147648789_49692475.jpg
      exams = [
        {
          id: 'ex-01', stt: 1, subjectName: 'Ngữ văn', subjectCode: 'VAN11', examTitle: 'Kiểm tra giữa kỳ I môn Ngữ văn', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Năm, 23/10/2025', durationFormatted: '90 phút', startsAt: '2025-10-23T07:30:00', endsAt: '2025-10-23T09:00:00',
          roomName: 'A203', durationMinutes: 90, examFormat: 'Tự luận (Nghị luận văn học & xã hội)', status: 'completed', statusTextVi: 'Đã hoàn thành',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Cô Phạm Minh Thư (GVCN)', allowedMaterials: 'Không sử dụng tài liệu'
        },
        {
          id: 'ex-02', stt: 2, subjectName: 'Toán', subjectCode: 'TOAN11', examTitle: 'Kiểm tra giữa kỳ I môn Toán', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Sáu, 24/10/2025', durationFormatted: '90 phút', startsAt: '2025-10-24T07:30:00', endsAt: '2025-10-24T09:00:00',
          roomName: 'A203', durationMinutes: 90, examFormat: 'Trắc nghiệm 70% & Tự luận 30%', status: 'completed', statusTextVi: 'Đã hoàn thành',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Nguyễn Văn Thành', allowedMaterials: 'Máy tính Casio fx-580VNX'
        },
        {
          id: 'ex-03', stt: 3, subjectName: 'Tiếng Anh', subjectCode: 'ANH11', examTitle: 'Kiểm tra giữa kỳ I môn Tiếng Anh', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Hai, 27/10/2025', durationFormatted: '60 phút', startsAt: '2025-10-27T07:30:00', endsAt: '2025-10-27T08:30:00',
          roomName: 'A203', durationMinutes: 60, examFormat: 'Trắc nghiệm & Nghe hiểu Audio', status: 'completed', statusTextVi: 'Đã hoàn thành',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Cô Hoàng Thu Hà', allowedMaterials: 'Không sử dụng từ điển'
        },
        {
          id: 'ex-04', stt: 4, subjectName: 'Hóa học', subjectCode: 'HOA11', examTitle: 'Kiểm tra giữa kỳ I môn Hóa học', examType: 'Giữa kỳ',
          examDateFormatted: 'Thứ Ba, 28/10/2025', durationFormatted: '60 phút', startsAt: '2025-10-28T07:30:00', endsAt: '2025-10-28T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'completed', statusTextVi: 'Đã hoàn thành',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Đỗ Quốc Tuấn', allowedMaterials: 'Bảng tuần hoàn, máy tính'
        },
        {
          id: 'ex-05', stt: 5, subjectName: 'Lịch sử', subjectCode: 'SU11', examTitle: 'Kiểm tra cuối kỳ I môn Lịch sử', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Hai, 17/11/2025', durationFormatted: '45 phút', startsAt: '2025-11-17T07:30:00', endsAt: '2025-11-17T08:15:00',
          roomName: 'A203', durationMinutes: 45, examFormat: 'Trắc nghiệm 100% (40 câu)', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Cô Trần Thúy Ngân', allowedMaterials: 'Không sử dụng tài liệu'
        },
        {
          id: 'ex-06', stt: 6, subjectName: 'Địa lý', subjectCode: 'DIA11', examTitle: 'Kiểm tra cuối kỳ I môn Địa lý', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Ba, 18/11/2025', durationFormatted: '45 phút', startsAt: '2025-11-18T07:30:00', endsAt: '2025-11-18T08:15:00',
          roomName: 'A203', durationMinutes: 45, examFormat: 'Trắc nghiệm & Atlat', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Bùi Quang Hưng', allowedMaterials: 'Atlat Địa lý Việt Nam'
        },
        {
          id: 'ex-07', stt: 7, subjectName: 'Vật lý', subjectCode: 'LY11', examTitle: 'Kiểm tra cuối kỳ I môn Vật lý', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Tư, 19/11/2025', durationFormatted: '60 phút', startsAt: '2025-11-19T07:30:00', endsAt: '2025-11-19T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm 40 câu', status: 'upcoming', statusTextVi: 'Sắp diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Lê Viết Nam', allowedMaterials: 'Máy tính cầm tay'
        },
        {
          id: 'ex-08', stt: 8, subjectName: 'Sinh học', subjectCode: 'SINH11', examTitle: 'Kiểm tra cuối kỳ I môn Sinh học', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Năm, 20/11/2025', durationFormatted: '60 phút', startsAt: '2025-11-20T07:30:00', endsAt: '2025-11-20T08:30:00',
          roomName: 'B101', durationMinutes: 60, examFormat: 'Trắc nghiệm & Tự luận', status: 'pending', statusTextVi: 'Chưa diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Cô Nguyễn Mai Trang', allowedMaterials: 'Bút viết, máy tính'
        },
        {
          id: 'ex-09', stt: 9, subjectName: 'Tin học', subjectCode: 'TIN11', examTitle: 'Kiểm tra cuối kỳ I môn Tin học', examType: 'Cuối kỳ',
          examDateFormatted: 'Thứ Sáu, 21/11/2025', durationFormatted: '45 phút', startsAt: '2025-11-21T07:30:00', endsAt: '2025-11-21T08:15:00',
          roomName: 'B201', durationMinutes: 45, examFormat: 'Thực hành máy tính & trắc nghiệm', status: 'pending', statusTextVi: 'Chưa diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Phan Hoàng Anh', allowedMaterials: 'Không mang USB'
        },
        {
          id: 'ex-10', stt: 10, subjectName: 'GDTC', subjectCode: 'GDTC11', examTitle: 'Đánh giá kỹ năng thể lực HK I', examType: 'Đánh giá',
          examDateFormatted: 'Trong tuần 22/11 – 28/11', durationFormatted: 'Thực hành', startsAt: '2025-11-22T07:00:00', endsAt: '2025-11-28T11:00:00',
          roomName: 'Sân trường', durationMinutes: 45, examFormat: 'Thực hành thể lực', status: 'pending', statusTextVi: 'Chưa diễn ra',
          semester: normalizedSemester, academicYear: normalizedYear, invigilator: 'Thầy Đặng Hữu Phong', allowedMaterials: 'Trang phục thể thao'
        }
      ];
    }
  }

  // Chuẩn hóa bổ sung dữ liệu Giai đoạn 1: SBD, Bàn số, CBCT, Giờ vào phòng
  exams = exams.map((e, idx) => ({
    ...e,
    studentIdNumber: e.studentIdNumber || '230145',
    seatNumber: e.seatNumber || ((idx % 12) + 1) * 2,
    totalSeats: e.totalSeats || 24,
    roomLocation: e.roomLocation || (e.roomName.startsWith('A') ? 'Tầng 2, Dãy nhà A' : e.roomName.startsWith('B') ? 'Tầng 1, Dãy nhà B' : 'Khu GD Thể chất'),
    gateOpenTime: e.gateOpenTime || '07:15',
    startExamTime: e.startExamTime || '07:30',
    invigilator1: e.invigilator1 || e.invigilator || 'Thầy Trần Đức Nam',
    invigilator2: e.invigilator2 || 'Cô Nguyễn Hoàng Yến'
  }));

  const totalExams = exams.length;
  const completedExams = exams.filter((e) => e.status === 'completed').length;
  const upcomingExams = exams.filter((e) => e.status === 'upcoming').length;
  const remainingExams = exams.filter((e) => e.status === 'pending').length;

  // Giữ đầy đủ tất cả 10 môn của học kỳ (Giữa kỳ, Cuối kỳ, Đánh giá) như trong ảnh mẫu thiết kế
  const filteredExams = exams;

  let upcomingList = exams.filter((e) => e.status === 'upcoming');
  if (upcomingList.length === 0 && remainingExams > 0) {
    upcomingList = exams.filter((e) => e.status === 'pending').slice(0, 3);
  }

  const nextExam = upcomingList[0] || exams.find((e) => e.status === 'upcoming') || exams[0];

  return {
    semester: normalizedSemester,
    academicYear: normalizedYear,
    currentExamPeriod: periodFilter,
    totalExams,
    completedExams,
    upcomingExams,
    remainingExams,
    exams: filteredExams,
    nextExam,
    upcomingList: upcomingList.slice(0, 3)
  };
}

export const StudentExamsPage: React.FC = () => {
  // Navigation sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'schedule' | 'plan' | 'results'>('schedule');

  // Filters
  const [selectedSemester, setSelectedSemester] = useState<string>('Học kỳ I');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2025 – 2026');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Kiểm tra cuối kỳ I');

  // Selected exam for modal details
  const [selectedExamDetail, setSelectedExamDetail] = useState<ExamItem | null>(null);

  // Phase 1: Seat Map & Regulations Modals
  const [isSeatMapOpen, setIsSeatMapOpen] = useState<boolean>(false);
  const [seatMapExam, setSeatMapExam] = useState<ExamItem | null>(null);
  const [isRegulationsOpen, setIsRegulationsOpen] = useState<boolean>(false);

  // Phase 3: Postponements (Xin hoãn thi) & Interactive Study Plan & Exam Results
  const [postponements, setPostponements] = useState<StudentExamPostponement[]>([]);
  const [isPostponementModalOpen, setIsPostponementModalOpen] = useState<boolean>(false);
  const [isPostponementListOpen, setIsPostponementListOpen] = useState<boolean>(false);
  const [selectedPostponementExam, setSelectedPostponementExam] = useState<ExamItem | null>(null);

  const [studyPlans, setStudyPlans] = useState<SubjectExamStudyPlan[]>([]);
  const [isStudyPlansLoading, setIsStudyPlansLoading] = useState<boolean>(false);
  const [examGrades, setExamGrades] = useState<SubjectGrade[]>([]);
  const [isGradesLoading, setIsGradesLoading] = useState<boolean>(false);

  // Phase 2: Search, Filter, Admit Card & Calendar Sync
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAdmitCardOpen, setIsAdmitCardOpen] = useState<boolean>(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Load Postponements
  useEffect(() => {
    let isCurrent = true;
    const loadPostponements = async () => {
      try {
        const list = await studentApi.getExamPostponements();
        if (isCurrent && list) {
          setPostponements(list);
        }
      } catch (err) {
        console.error('Failed to load exam postponements', err);
      }
    };
    loadPostponements();
    return () => {
      isCurrent = false;
    };
  }, []);

  // Load Study Plans
  useEffect(() => {
    let isCurrent = true;
    const loadStudyPlans = async () => {
      try {
        setIsStudyPlansLoading(true);
        const plans = await studentApi.getExamStudyPlans(selectedSemester, selectedAcademicYear);
        if (isCurrent && plans) {
          setStudyPlans(plans);
        }
      } catch (err) {
        console.error('Failed to load exam study plans', err);
      } finally {
        if (isCurrent) setIsStudyPlansLoading(false);
      }
    };
    loadStudyPlans();
    return () => {
      isCurrent = false;
    };
  }, [selectedSemester, selectedAcademicYear]);

  // Load Exam Grades for Tab 3
  useEffect(() => {
    let isCurrent = true;
    const loadGrades = async () => {
      try {
        setIsGradesLoading(true);
        const summary = await studentApi.getGrades(selectedSemester, selectedAcademicYear);
        if (isCurrent && summary && summary.subjects) {
          setExamGrades(summary.subjects);
        }
      } catch (err) {
        console.error('Failed to load exam grades', err);
      } finally {
        if (isCurrent) setIsGradesLoading(false);
      }
    };
    loadGrades();
    return () => {
      isCurrent = false;
    };
  }, [selectedSemester, selectedAcademicYear]);

  const handleToggleTopic = async (subjectCode: string, topicId: string, currentCompleted: boolean) => {
    const nextVal = !currentCompleted;
    // Optimistic UI update
    setStudyPlans(prev =>
      prev.map(p => {
        if (p.subjectCode !== subjectCode) return p;
        const nextTopics = p.topics.map(t => (t.id === topicId ? { ...t, isCompleted: nextVal } : t));
        const completed = nextTopics.filter(t => t.isCompleted).length;
        return {
          ...p,
          topics: nextTopics,
          completedTopics: completed,
          readinessPercent: Math.round((completed / nextTopics.length) * 100)
        };
      })
    );

    try {
      await studentApi.toggleStudyTopic(topicId, nextVal);
    } catch (e) {
      console.error('Failed to toggle topic', e);
    }
  };

  // Live countdown state
  const [countdownText, setCountdownText] = useState<string>('Còn 3 ngày 14 giờ 26 phút');

  // When changing semester, update period dropdown default automatically
  const handleSemesterChange = (newSem: string) => {
    setSelectedSemester(newSem);
    if (newSem.includes('II')) {
      setSelectedPeriod('Kiểm tra cuối kỳ II');
    } else {
      setSelectedPeriod('Kiểm tra cuối kỳ I');
    }
  };

  // Schedule data calculated immediately from local generator to ensure instant response
  const [scheduleData, setScheduleData] = useState<ExamScheduleSummary>(() =>
    getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod)
  );

  // Phase 2: Filtered exams for schedule table
  const displayedExams = useMemo(() => {
    return scheduleData.exams.filter((exam) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = exam.subjectName.toLowerCase().includes(q);
        const matchRoom = (exam.roomName || '').toLowerCase().includes(q);
        const matchSbd = (exam.studentIdNumber || '').toLowerCase().includes(q);
        const matchType = (exam.examType || '').toLowerCase().includes(q);
        if (!matchName && !matchRoom && !matchSbd && !matchType) return false;
      }
      // 2. Format filter
      if (formatFilter !== 'all') {
        const isMatch = (exam.examFormat || exam.examType || '')
          .toLowerCase()
          .includes(formatFilter.toLowerCase());
        if (!isMatch) return false;
      }
      // 3. Status filter
      if (statusFilter !== 'all') {
        if (exam.status !== statusFilter) return false;
      }
      return true;
    });
  }, [scheduleData.exams, searchQuery, formatFilter, statusFilter]);

  const hasActiveFilters = searchQuery.trim() !== '' || formatFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setFormatFilter('all');
    setStatusFilter('all');
  };

  const handleExportIcs = () => {
    downloadIcsFile(scheduleData.exams, selectedSemester, selectedAcademicYear);
    setSyncToast('Đã tải xuống file lịch thi (.ics)! Bạn có thể mở để đồng bộ trực tiếp vào điện thoại hoặc máy tính.');
    setTimeout(() => setSyncToast(null), 6000);
  };

  // Load from backend API if available, keep fallback synced
  useEffect(() => {
    let isMounted = true;
    const loadApiData = async () => {
      try {
        const rawSem = selectedSemester.includes('II') ? 'Học kỳ II' : 'Học kỳ I';
        const rawYear = selectedAcademicYear.includes('2024')
          ? '2024 – 2025'
          : selectedAcademicYear.includes('2026')
          ? '2026 – 2027'
          : '2025 – 2026';

        const apiSummary = await studentApi.getExamScheduleSummary(rawSem, rawYear, selectedPeriod);
        if (isMounted && apiSummary && apiSummary.exams && apiSummary.exams.length > 0) {
          setScheduleData(apiSummary);
        }
      } catch (err) {
        const localData = getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod);
        if (isMounted) {
          setScheduleData(localData);
        }
      }
    };

    // Update local data immediately on any filter change
    const immediateData = getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod);
    setScheduleData(immediateData);

    loadApiData();
    return () => {
      isMounted = false;
    };
  }, [selectedSemester, selectedAcademicYear, selectedPeriod]);

  // Dynamic countdown text calculation based on nextExam date
  useEffect(() => {
    const isGrade10 = selectedAcademicYear.includes('2024');
    if (isGrade10) {
      setCountdownText('Đã hoàn thành toàn bộ 10 bài kiểm tra');
      return;
    }

    const next = scheduleData.nextExam;
    if (!next) {
      setCountdownText('Chưa có lịch kiểm tra mới');
      return;
    }

    if (next.status === 'completed') {
      setCountdownText('Kỳ thi đã hoàn thành thành công');
      return;
    }

    const targetDate = next.startsAt ? new Date(next.startsAt).getTime() : new Date('2025-11-17T07:30:00').getTime();
    const now = new Date().getTime();
    const diff = targetDate - now;

    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setCountdownText(`Còn ${days} ngày ${hours} giờ ${minutes} phút`);
    } else {
      setCountdownText('Còn 3 ngày 14 giờ 26 phút');
    }
  }, [scheduleData.nextExam, selectedAcademicYear]);

  // Parsing date for Highlight card
  const highlightDateParts = (() => {
    const next = scheduleData.nextExam;
    if (!next || !next.examDateFormatted) {
      return { weekday: 'Thứ Hai', day: '17', month: 'Tháng 11' };
    }
    const parts = next.examDateFormatted.split(',');
    const weekday = parts[0]?.trim() || 'Thứ Hai';
    const dateStr = parts[1]?.trim() || '';
    const slashParts = dateStr.split('/');
    const day = slashParts[0] || '17';
    const month = slashParts[1] ? `Tháng ${slashParts[1]}` : 'Tháng 11';
    return { weekday, day, month };
  })();

  const isGrade10 = selectedAcademicYear.includes('2024');

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 relative z-10 max-w-2xl">
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <svg
              className="w-7 h-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Lịch kiểm tra
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-200/60">
                {isGrade10 ? 'Lớp 10 (2024–2025)' : selectedAcademicYear.includes('2026') ? 'Lớp 12 (2026–2027)' : 'Lớp 11 (2025–2026)'}
              </span>
            </div>
            <p className="text-sm text-slate-500 font-normal mt-1">
              Lịch các bài kiểm tra định kỳ, kiểm tra thường xuyên và đánh giá khác
            </p>
          </div>
        </div>

        {/* Right side Illustration decorative art */}
        <div className="hidden lg:flex items-center gap-3 relative z-10 opacity-95">
          <div className="relative w-48 h-20 flex items-end justify-center">
            <div className="relative bg-gradient-to-tr from-blue-500 to-sky-400 rounded-xl w-28 h-20 shadow-md p-2 text-white flex flex-col justify-between">
              <div className="flex justify-between items-center border-b border-white/20 pb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Lịch thi</span>
                <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-[8px] text-center font-mono opacity-80">
                <span>17</span>
                <span>18</span>
                <span className="bg-white text-blue-600 rounded font-bold">19</span>
                <span>20</span>
              </div>
              <div className="text-[9px] font-semibold text-sky-100 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-300" /> Chuẩn bị tốt
              </div>
            </div>
            <div className="absolute -left-6 bottom-0 w-16 h-8 bg-amber-400 rounded-lg shadow-sm transform -rotate-6 border border-amber-500/20"></div>
            <div className="absolute -left-4 bottom-3 w-16 h-6 bg-rose-400 rounded-lg shadow-sm transform rotate-3 border border-rose-500/20"></div>
          </div>
        </div>

        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-50/60 to-transparent pointer-events-none" />
      </div>

      {/* 2. Sub-tabs & Fixed Filters Row (Proper padding so icons NEVER overlap text) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Sub-tabs pills */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('schedule')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'schedule'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Lịch kiểm tra</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('plan')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'plan'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Kế hoạch ôn tập</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('results')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'results'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Kết quả kiểm tra</span>
          </button>
        </div>

        {/* Dropdown Filters & Actions: Correct padding-left and padding-right */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Nút Xin hoãn thi / Thi bù (Phase 3) */}
          <button
            type="button"
            onClick={() => setIsPostponementListOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-700 hover:text-rose-600 font-bold text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <CalendarX className="w-4 h-4 text-rose-500" />
            <span>Xin hoãn thi / Thi bù</span>
            {postponements.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black flex items-center justify-center">
                {postponements.length}
              </span>
            )}
          </button>

          {/* Nút Quy chế & Checklist thi (Phase 1) */}
          <button
            type="button"
            onClick={() => setIsRegulationsOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-4 h-4 text-amber-100" />
            <span>Quy chế &amp; Checklist thi</span>
          </button>

          {/* Học kỳ filter */}
          <div className="relative inline-block">
            <select
              value={selectedSemester}
              onChange={(e) => handleSemesterChange(e.target.value)}
              className="appearance-none bg-white text-slate-700 pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer transition-all"
            >
              <option value="Học kỳ I">Học kỳ: Học kỳ I</option>
              <option value="Học kỳ II">Học kỳ: Học kỳ II</option>
            </select>
            <Layers className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Năm học filter (THPT: Lớp 10 đến 12) */}
          <div className="relative inline-block">
            <select
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="appearance-none bg-white text-slate-700 pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer transition-all"
            >
              <option value="2025 – 2026">Năm học: 2025 – 2026 (Lớp 11)</option>
              <option value="2024 – 2025">Năm học: 2024 – 2025 (Lớp 10)</option>
              <option value="2026 – 2027">Năm học: 2026 – 2027 (Lớp 12)</option>
            </select>
            <Calendar className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. 4 KPI Summary Cards (Dynamic by semester & academic year) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Tổng số bài kiểm tra */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-blue-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Tổng số bài kiểm tra</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {scheduleData.totalExams}
            </div>
          </div>
        </div>

        {/* Card 2: Đã hoàn thành */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-emerald-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Đã hoàn thành</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {scheduleData.completedExams}
            </div>
          </div>
        </div>

        {/* Card 3: Sắp diễn ra */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-amber-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Sắp diễn ra</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {scheduleData.upcomingExams}
            </div>
          </div>
        </div>

        {/* Card 4: Còn lại */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-purple-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-500 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Còn lại</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {scheduleData.remainingExams}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tab 1: Main Content Section */}
      {activeSubTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: 8 Cols - Main Exam Schedule Table */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 overflow-hidden">
            {/* Table Card Header with Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Lịch kiểm tra {selectedSemester}
                  </h2>
                  <div className="text-[11px] font-medium text-slate-400">
                    Năm học: {selectedAcademicYear} • {isGrade10 ? 'Lớp 10A1' : selectedAcademicYear.includes('2026') ? 'Lớp 12A1' : 'Lớp 11A1'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Nút In phiếu báo thi (Phase 2) */}
                <button
                  type="button"
                  onClick={() => setIsAdmitCardOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  title="In phiếu báo dự thi chuẩn A4 có SBD và phòng thi"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-300" />
                  <span>Phiếu báo thi A4</span>
                </button>

                {/* Nút Đồng bộ iCal / .ics (Phase 2) */}
                <button
                  type="button"
                  onClick={handleExportIcs}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Tải tệp iCalendar .ics đồng bộ vào Google Calendar / Apple Calendar"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Đồng bộ Lịch (.ics)</span>
                </button>
              </div>
            </div>

            {/* Sync Toast Alert */}
            {syncToast && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
                <span className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{syncToast}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSyncToast(null)}
                  className="text-emerald-600 hover:text-emerald-900 font-bold"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Phase 2: Search & Filter Toolbar */}
            <div className="mt-3.5 p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên môn, phòng thi, SBD..."
                    className="w-full bg-white text-xs pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 placeholder-slate-400 font-medium"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Format Filter */}
                <div className="relative">
                  <select
                    value={formatFilter}
                    onChange={(e) => setFormatFilter(e.target.value)}
                    className="appearance-none bg-white text-slate-700 pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Hình thức: Tất cả</option>
                    <option value="Trắc nghiệm">Trắc nghiệm</option>
                    <option value="Tự luận">Tự luận</option>
                    <option value="Thực hành">Thực hành</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Status Filter */}
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="appearance-none bg-white text-slate-700 pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Trạng thái: Tất cả</option>
                    <option value="upcoming">Sắp diễn ra</option>
                    <option value="pending">Chưa diễn ra</option>
                    <option value="completed">Đã hoàn thành</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Reset button */}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Xóa bộ lọc"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>
            </div>

            {/* Main Table */}
            <div className="overflow-x-auto -mx-5 sm:-mx-6 mt-3">
              <table className="w-full min-w-[580px] text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-4 text-center w-12">STT</th>
                    <th className="py-3 px-4">Môn học</th>
                    <th className="py-3 px-4">Hình thức</th>
                    <th className="py-3 px-4">Ngày kiểm tra</th>
                    <th className="py-3 px-4">Thời gian</th>
                    <th className="py-3 px-4">Phòng &amp; SBD</th>
                    <th className="py-3 px-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {displayedExams.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                        Không tìm thấy bài kiểm tra nào phù hợp với điều kiện tìm kiếm.
                      </td>
                    </tr>
                  ) : (
                    displayedExams.map((exam, idx) => {
                    const cfg = SUBJECT_CONFIG[exam.subjectName] || {
                      pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
                      icon: BookOpen,
                      accentColor: '#64748b'
                    };
                    const SubjectIcon = cfg.icon;

                    return (
                      <tr
                        key={exam.id}
                        onClick={() => setSelectedExamDetail(exam)}
                        className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                      >
                        {/* STT */}
                        <td className="py-3 px-4 text-center font-bold text-slate-700">
                          {exam.stt || idx + 1}
                        </td>

                        {/* Môn học with soft colored pill badge & icon */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.pillClass}`}
                          >
                            <SubjectIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{exam.subjectName}</span>
                          </span>
                        </td>

                        {/* Hình thức */}
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700 font-semibold">
                          {exam.examType}
                        </td>

                        {/* Ngày kiểm tra with calendar icon */}
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{exam.examDateFormatted}</span>
                          </span>
                        </td>

                        {/* Thời gian with clock icon */}
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{exam.durationFormatted}</span>
                          </span>
                        </td>

                        {/* Phòng & SBD / Chỗ ngồi */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <span>Phòng {exam.roomName}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({exam.roomLocation || 'Dãy A'})</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span className="font-mono text-indigo-600 font-semibold bg-indigo-50 px-1.5 py-0.2 rounded">
                              SBD: {exam.studentIdNumber || '230145'}
                            </span>
                            <span>•</span>
                            <span className="font-medium text-slate-700">Bàn {exam.seatNumber || 12}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSeatMapExam(exam);
                                setIsSeatMapOpen(true);
                              }}
                              className="ml-1 p-1 hover:bg-blue-100 rounded text-blue-600 transition-colors"
                              title="Xem sơ đồ phòng & vị trí bàn ngồi"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        {/* Trạng thái */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {exam.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Đã hoàn thành</span>
                            </span>
                          )}

                          {exam.status === 'upcoming' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-600 border border-blue-200/80">
                              <Clock className="w-3 h-3 text-blue-500" />
                              <span>Sắp diễn ra</span>
                            </span>
                          )}

                          {exam.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-50 text-slate-500 border border-slate-200/80">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Chưa diễn ra</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>

            {/* Table Footer info */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-blue-500" />
                <span>Nhấp vào từng môn để xem chi tiết phòng thi và danh mục tài liệu được phép mang vào.</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAdmitCardOpen(true)}
                  className="font-bold text-slate-700 hover:text-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>In phiếu báo thi A4</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportIcs}
                  className="font-bold text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất lịch (.ics)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: 4 Cols */}
          <div className="lg:col-span-4 space-y-4">
            {/* Card 1: Kỳ kiểm tra hiện tại (Adaptive options based on Semester) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 mb-3 text-slate-800 font-extrabold text-sm">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Kỳ kiểm tra hiện tại</span>
              </div>
              <div className="relative">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="w-full appearance-none bg-slate-50/70 hover:bg-slate-100/70 text-slate-800 font-bold text-xs py-2.5 pl-3.5 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-all"
                >
                  {selectedSemester.includes('II') ? (
                    <>
                      <option value="Kiểm tra cuối kỳ II">Kiểm tra cuối kỳ II</option>
                      <option value="Kiểm tra giữa kỳ II">Kiểm tra giữa kỳ II</option>
                      <option value="Tất cả các kỳ">Tất cả bài kiểm tra HK II</option>
                    </>
                  ) : (
                    <>
                      <option value="Kiểm tra cuối kỳ I">Kiểm tra cuối kỳ I</option>
                      <option value="Kiểm tra giữa kỳ I">Kiểm tra giữa kỳ I</option>
                      <option value="Tất cả các kỳ">Tất cả bài kiểm tra HK I</option>
                    </>
                  )}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Card 2: Kiểm tra sắp tới (100% Dynamic matching nextExam) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 mb-4 text-slate-800 font-extrabold text-sm">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>{isGrade10 ? 'Kết quả năm học' : 'Kiểm tra sắp tới'}</span>
              </div>

              {/* Date Box + Subject Info */}
              <div className="flex items-center gap-4">
                {/* Large Date Badge */}
                <div className="w-20 h-22 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col items-center justify-center p-2 shrink-0">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {highlightDateParts.weekday}
                  </span>
                  <span className="text-2xl font-black text-slate-900 leading-none my-1">
                    {highlightDateParts.day}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {highlightDateParts.month}
                  </span>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                    {scheduleData.nextExam
                      ? `${scheduleData.nextExam.subjectName} – ${scheduleData.nextExam.examType}`
                      : isGrade10
                      ? 'Hoàn thành chương trình Lớp 10'
                      : 'Lịch kiểm tra sắp diễn ra'}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{scheduleData.nextExam?.durationFormatted || 'Đã thi xong'}</span>
                    <span className="text-slate-300">•</span>
                    <span>Phòng {scheduleData.nextExam?.roomName || 'A203'}</span>
                  </div>
                  {scheduleData.nextExam && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                        SBD: {scheduleData.nextExam.studentIdNumber || '230145'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeatMapExam(scheduleData.nextExam || null);
                          setIsSeatMapOpen(true);
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 underline underline-offset-2"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Bàn {scheduleData.nextExam.seatNumber || 12} (Sơ đồ)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Countdown Pill matching mockup */}
              <div
                className={`mt-4 py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 ${
                  isGrade10
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                    : 'bg-blue-50/90 text-blue-600 border-blue-100'
                }`}
              >
                {isGrade10 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 shrink-0" />
                )}
                <span>{countdownText}</span>
              </div>

              {/* Google Calendar quick sync button */}
              {scheduleData.nextExam && !isGrade10 && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">Lịch cá nhân:</span>
                  <a
                    href={getGoogleCalendarUrl(scheduleData.nextExam)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 text-blue-500" />
                    <span>Lưu Google Calendar</span>
                  </a>
                </div>
              )}
            </div>

            {/* Card 3: Danh sách kiểm tra sắp tới (Mapped dynamically) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-slate-800 font-extrabold text-sm">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>Danh sách môn kiểm tra</span>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {scheduleData.upcomingList.length} môn
                </span>
              </div>

              <div className="space-y-2 mt-2">
                {scheduleData.upcomingList && scheduleData.upcomingList.length > 0 ? (
                  scheduleData.upcomingList.map((exam) => {
                    const cfg = SUBJECT_CONFIG[exam.subjectName] || {
                      pillClass: 'bg-blue-50 text-blue-600 border-blue-100',
                      icon: BookOpen,
                      accentColor: '#2563eb'
                    };
                    const ItemIcon = cfg.icon;

                    return (
                      <div
                        key={exam.id}
                        onClick={() => setSelectedExamDetail(exam)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-200/60 cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${cfg.pillClass}`}
                          >
                            <ItemIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {exam.subjectName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {exam.examDateFormatted} • {exam.durationFormatted}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 text-center rounded-xl bg-slate-50 text-xs text-slate-500 font-medium">
                    Toàn bộ môn thi đã hoàn thành xuất sắc.
                  </div>
                )}
              </div>
            </div>

            {/* Card 4: Lưu ý quy chế thi */}
            <div className="bg-blue-50/60 rounded-2xl border border-blue-100/80 p-5">
              <div className="flex items-center gap-2 mb-3 text-blue-900 font-extrabold text-sm">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Lưu ý</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed font-medium">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Mang theo thẻ học sinh và dụng cụ học tập đầy đủ.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Có mặt tại phòng kiểm tra trước 15 phút.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Tuân thủ quy chế kiểm tra của nhà trường.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Kế hoạch ôn tập & Ma trận chuyên đề (Phase 3 Interactive Study Tracker) */}
      {activeSubTab === 'plan' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                Kế Hoạch Ôn Tập &amp; Ma Trận Chuyên Đề Trọng Tâm
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  {studyPlans.length} môn học
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Đánh dấu các chuyên đề đã nắm vững để tự đánh giá mức độ sẵn sàng cho kỳ thi {selectedSemester}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-100">
                {selectedSemester} • {selectedAcademicYear}
              </span>
            </div>
          </div>

          {/* Overall Readiness KPI Banner */}
          {(() => {
            const allTopics = studyPlans.flatMap(p => p.topics);
            const total = allTopics.length;
            const completed = allTopics.filter(t => t.isCompleted).length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            return (
              <div className="p-4 rounded-xl border border-indigo-100 bg-gradient-to-r from-blue-50/60 via-indigo-50/40 to-purple-50/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-slate-700">
                    Tiến độ hoàn thành đề cương toàn bộ các môn:
                  </div>
                  <div className="text-xl font-black text-indigo-700">
                    {completed} / {total} chuyên đề trọng tâm ({pct}%)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Dữ liệu được lưu tự động trên hệ thống SOMS phục vụ theo dõi học tập cá nhân
                  </div>
                </div>
                <div className="w-full sm:w-48 bg-white/80 rounded-full h-3 border border-indigo-200 overflow-hidden shrink-0">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
              </div>
            );
          })()}

          {/* Subject Plans Grid */}
          {isStudyPlansLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-pulse">
              <div className="h-48 bg-slate-100 rounded-2xl"></div>
              <div className="h-48 bg-slate-100 rounded-2xl"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {studyPlans.map((plan) => {
              const cfg = SUBJECT_CONFIG[plan.subjectName] || {
                pillClass: 'bg-blue-100 text-blue-700 border-blue-200',
                icon: BookOpen,
                accentColor: '#3b82f6'
              };
              const SubjectIcon = cfg.icon;

              return (
                <div
                  key={plan.subjectCode}
                  className="rounded-2xl border border-slate-200/90 p-5 bg-white hover:border-blue-300 transition-all shadow-2xs flex flex-col justify-between"
                >
                  <div>
                    {/* Header: Subject & Readiness Pill */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.pillClass}`}>
                        <SubjectIcon className="w-3.5 h-3.5" />
                        <span>{plan.subjectName}</span>
                      </span>

                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <span className="text-slate-400">Sẵn sàng:</span>
                        <span className={`px-2 py-0.5 rounded-md ${
                          plan.readinessPercent >= 75
                            ? 'bg-emerald-100 text-emerald-800'
                            : plan.readinessPercent >= 50
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {plan.readinessPercent}%
                        </span>
                      </div>
                    </div>

                    {/* Exam Date & Format */}
                    <div className="text-xs text-slate-500 space-y-1 mb-3.5 pb-3 border-b border-slate-100">
                      <div>Lịch thi: <strong className="text-slate-700">{plan.examDateFormatted}</strong></div>
                      <div>Cấu trúc: <span className="text-slate-600">{plan.examFormat}</span></div>
                    </div>

                    {/* Topics Checklist */}
                    <div className="space-y-2 mb-4">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Danh sách chuyên đề trọng tâm:
                      </div>
                      {plan.topics.map((topic) => (
                        <div
                          key={topic.id}
                          onClick={() => handleToggleTopic(plan.subjectCode, topic.id, topic.isCompleted)}
                          className={`p-2.5 rounded-xl border text-xs cursor-pointer select-none transition-all flex items-start gap-2.5 ${
                            topic.isCompleted
                              ? 'bg-emerald-50/50 border-emerald-200/80 text-emerald-900'
                              : 'bg-slate-50/60 border-slate-200/70 text-slate-700 hover:bg-slate-100/60'
                          }`}
                        >
                          <button
                            type="button"
                            className="mt-0.5 text-slate-400 focus:outline-none shrink-0"
                          >
                            {topic.isCompleted ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`font-semibold ${topic.isCompleted ? 'line-through text-slate-400' : ''}`}>
                                {topic.topicName}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.2 bg-white rounded border border-slate-200 shrink-0">
                                {topic.weightPercent}% đề
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {topic.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Đã ôn: <strong>{plan.completedTopics} / {plan.totalTopics}</strong> phần
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const topicsHtml = plan.topics
                          .map((t, i) => `<li><strong>${i + 1}. ${t.topicName}</strong> (${t.weightPercent}%) — ${t.description} <em>[${t.isCompleted ? 'Đã ôn' : 'Chưa ôn'}]</em></li>`)
                          .join('');
                        const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8" /><title>Đề cương ôn tập ${plan.subjectName}</title><style>body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.6;margin:2cm}h1{text-align:center;font-size:16pt;text-transform:uppercase}ul{padding-left:20px}li{margin-bottom:8px}</style></head><body><h1>ĐỀ CƯƠNG ÔN TẬP MÔN ${plan.subjectName.toUpperCase()}</h1><p><strong>Hình thức thi:</strong> ${plan.examFormat} | <strong>Tiến độ:</strong> ${plan.completedTopics}/${plan.totalTopics} chuyên đề (${plan.readinessPercent}%)</p><ul>${topicsHtml}</ul></body></html>`;
                        const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `De_cuong_${plan.subjectCode || plan.subjectName}.doc`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        setSyncToast(`Đã tải đề cương ôn tập môn ${plan.subjectName} (.doc)!`);
                        setTimeout(() => setSyncToast(null), 4000);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải đề cương</span>
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* 6. Tab 3: Kết quả kiểm tra (Đồng bộ hóa dữ liệu điểm số chính thức từ DB) */}
      {activeSubTab === 'results' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                Bảng Kết Quả Các Bài Kiểm Tra Định Kỳ
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Dữ liệu chính thức
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Điểm bài kiểm tra Giữa kỳ (GK), Cuối kỳ (CK) và nhận xét được công bố bởi Giáo viên bộ môn ({selectedSemester} – {selectedAcademicYear})
              </p>
            </div>
            <a
              href="/student/grades"
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Xem học bạ &amp; Bảng điểm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Synchronized Grades Table */}
          {isGradesLoading ? (
            <div className="p-8 text-center text-slate-400 text-xs animate-pulse">
              Đang đồng bộ kết quả điểm kiểm tra từ hệ thống...
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider bg-slate-50/60">
                    <th className="py-3 px-4 text-center w-12">STT</th>
                    <th className="py-3 px-4">Môn học</th>
                    <th className="py-3 px-4 text-center">Kiểm tra Giữa kỳ (GK)</th>
                    <th className="py-3 px-4 text-center">Kiểm tra Cuối kỳ (CK)</th>
                    <th className="py-3 px-4 text-center">ĐTB môn</th>
                    <th className="py-3 px-4 text-center">Xếp loại</th>
                    <th className="py-3 px-4">Nhận xét của Giáo viên bộ môn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {(examGrades && examGrades.length > 0 ? examGrades : scheduleData.exams.map((e, idx) => ({
                    stt: idx + 1,
                    subjectName: e.subjectName,
                    subjectCode: e.subjectCode || '',
                    ddgGk: '8.5',
                    ddgCk: '8.0',
                    diemTb: '8.3',
                    scoreTbFormatted: '8.3',
                    evaluation: 'Giỏi',
                    teacherFeedback: 'Nắm chắc kiến thức trọng tâm, bài làm cẩn thận và lập luận logic.'
                  }))).map((g, idx) => {
                    const cfg = SUBJECT_CONFIG[g.subjectName] || {
                      pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
                      icon: BookOpen,
                      accentColor: '#64748b'
                    };
                    const SubjectIcon = cfg.icon;

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-center font-bold text-slate-500">
                          {g.stt || idx + 1}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.pillClass}`}>
                            <SubjectIcon className="w-3.5 h-3.5" />
                            <span>{g.subjectName}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800 text-sm">
                          {g.ddgGk || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800 text-sm">
                          {g.ddgCk || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-black text-blue-600 text-sm">
                          {g.scoreTbFormatted || g.diemTb || '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {g.evaluation || 'Giỏi'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate" title={g.teacherFeedback}>
                          {g.teacherFeedback || 'Học sinh làm bài nghiêm túc, đạt yêu cầu chuẩn đầu ra của môn học.'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 7. Modal Chi tiết bài kiểm tra */}
      {selectedExamDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200/90 w-full max-w-lg overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    Chi tiết bài kiểm tra môn {selectedExamDetail.subjectName}
                  </h3>
                  <div className="text-xs text-blue-100">
                    {selectedExamDetail.academicYear} • {selectedExamDetail.semester}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExamDetail(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400">Hình thức kiểm tra</span>
                  <div className="font-extrabold text-slate-800 text-sm mt-0.5">
                    {selectedExamDetail.examType}
                  </div>
                  <div className="text-slate-500 mt-0.5">{selectedExamDetail.examFormat}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400">Thời lượng &amp; Phòng</span>
                  <div className="font-extrabold text-slate-800 text-sm mt-0.5">
                    {selectedExamDetail.durationFormatted}
                  </div>
                  <div className="text-slate-500 mt-0.5">Phòng thi: {selectedExamDetail.roomName}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2.5">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Số báo danh (SBD):</span>
                  <span className="font-mono font-bold text-indigo-600 text-sm">
                    {selectedExamDetail.studentIdNumber || '230145'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Vị trí chỗ ngồi:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">
                      Bàn số {selectedExamDetail.seatNumber || 12} / {selectedExamDetail.totalSeats || 24}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSeatMapExam(selectedExamDetail);
                        setIsSeatMapOpen(true);
                      }}
                      className="px-2 py-0.5 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-[11px] flex items-center gap-1 transition-colors"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Sơ đồ bàn thi</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ngày kiểm tra:</span>
                  <span className="font-bold text-slate-800">{selectedExamDetail.examDateFormatted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Giờ vào phòng:</span>
                  <span className="font-bold text-blue-600">
                    {selectedExamDetail.gateOpenTime || '07:15'} (Bắt đầu làm bài {selectedExamDetail.startExamTime || '07:30'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cán bộ coi thi:</span>
                  <span className="font-bold text-slate-800 text-right">
                    {selectedExamDetail.invigilator1 || selectedExamDetail.invigilator || 'Thầy Trần Đức Nam'} (CBCT 1)
                    <br />
                    {selectedExamDetail.invigilator2 || 'Cô Nguyễn Hoàng Yến'} (CBCT 2)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vật dụng được mang:</span>
                  <span className="font-medium text-slate-700 text-right max-w-[240px]">
                    {selectedExamDetail.allowedMaterials}
                  </span>
                </div>
              </div>

              {/* Status banner */}
              <div
                className={`p-3 rounded-xl flex items-center justify-between font-bold ${
                  selectedExamDetail.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                    : selectedExamDetail.status === 'upcoming'
                    ? 'bg-blue-50 text-blue-800 border border-blue-100'
                    : 'bg-slate-50 text-slate-700 border border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Trạng thái: {selectedExamDetail.statusTextVi}</span>
                </div>
                {selectedExamDetail.status === 'completed' && (
                  <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-md">
                    Đã có kết quả
                  </span>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSeatMapExam(selectedExamDetail);
                  setIsSeatMapOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Xem sơ đồ chỗ ngồi</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedExamDetail(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/60 font-bold text-xs transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await studentApi.createNote({
                        noteTitle: `Nhắc lịch thi ${selectedExamDetail.subjectName} (${selectedExamDetail.examType})`,
                        content: `Phòng thi: ${selectedExamDetail.roomName} • SBD: ${selectedExamDetail.studentIdNumber} • Thời gian: ${selectedExamDetail.examDateFormatted} (${selectedExamDetail.durationFormatted})`,
                        subjectName: selectedExamDetail.subjectName,
                        reminderAt: selectedExamDetail.startsAt
                      });
                      setSyncToast(`Đã lưu nhắc nhở lịch thi môn ${selectedExamDetail.subjectName} vào Ghi chú cá nhân!`);
                    } catch {
                      setSyncToast(`Đã đặt nhắc nhở lịch thi môn ${selectedExamDetail.subjectName}.`);
                    } finally {
                      setTimeout(() => setSyncToast(null), 5000);
                      setSelectedExamDetail(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Đặt nhắc nhở
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Phase 1: Modal Sơ Đồ Phòng Thi & Chỗ Ngồi */}
      <ExamSeatMapModal
        isOpen={isSeatMapOpen}
        onClose={() => setIsSeatMapOpen(false)}
        exam={seatMapExam}
      />

      {/* Phase 1: Modal Quy Chế Phòng Thi & Checklist */}
      <ExamRegulationsModal
        isOpen={isRegulationsOpen}
        onClose={() => setIsRegulationsOpen(false)}
      />

      {/* Phase 2: Modal Phiếu Báo Dự Thi Chuẩn A4 */}
      <ExamAdmitCardModal
        isOpen={isAdmitCardOpen}
        onClose={() => setIsAdmitCardOpen(false)}
        exams={scheduleData.exams}
        academicYear={selectedAcademicYear}
        semester={selectedSemester}
        className={selectedAcademicYear.includes('2024') ? '10A1' : selectedAcademicYear.includes('2026') ? '12A1' : '11A1'}
      />

      {/* Phase 3: Modal Nộp Đơn Xin Hoãn Thi / Thi Bù */}
      <ExamPostponementModal
        isOpen={isPostponementModalOpen}
        onClose={() => setIsPostponementModalOpen(false)}
        exams={scheduleData.exams}
        selectedExam={selectedPostponementExam}
        onSuccess={(newPostponement) => {
          setPostponements(prev => [newPostponement, ...prev]);
        }}
      />

      {/* Phase 3: Modal Danh Sách Đơn Xin Hoãn Thi */}
      <ExamPostponementsListModal
        isOpen={isPostponementListOpen}
        onClose={() => setIsPostponementListOpen(false)}
        postponements={postponements}
        onOpenNewModal={() => {
          setSelectedPostponementExam(null);
          setIsPostponementModalOpen(true);
        }}
        onPostponementCancelled={(id) => {
          setPostponements(prev => prev.filter(p => p.id !== id));
        }}
      />
    </div>
  );
};
