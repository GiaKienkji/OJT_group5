import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldPlus,
  GraduationCap,
  BookOpen,
  ChevronRight,
  Bell,
  CreditCard,
  FileCheck2,
  Headphones,
  FileText,
  ChevronDown,
  X,
  Copy,
  Check,
  Printer,
  Phone,
  Mail,
  Building,
  QrCode,
  Loader2,
  Award,
  FilePlus,
  ExternalLink,
  ShieldCheck,
  PlayCircle,
  HelpCircle,
  MessageCircle,
  Landmark,
  AlertCircle,
  Receipt,
  Download
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import { CreatePaymentResponse, StudentFeeExemptionRequest, CreateFeeExemptionInput } from '../types/student.types';

interface FeeItemView {
  id: string;
  title: string;
  dueDate: string;
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  discountReason?: string;
  amountFormatted: string;
  status: 'paid' | 'unpaid' | 'pending';
  statusText: string;
  category: 'insurance' | 'service' | 'activity' | 'tuition';
  receiptCode?: string;
  paidAt?: string;
  description?: string;
}

interface RelatedNotice {
  id: string;
  title: string;
  date: string;
  hasRedDot?: boolean;
  content: string;
}

export const StudentFeesPage: React.FC = () => {
  // Dropdown filter states
  const [academicYear, setAcademicYear] = useState<string>('2025 – 2026');
  const [semester, setSemester] = useState<string>('Học kỳ I');
  const [showYearDropdown, setShowYearDropdown] = useState<boolean>(false);
  const [showSemDropdown, setShowSemDropdown] = useState<boolean>(false);

  // Modals state
  const [selectedFeeForPayment, setSelectedFeeForPayment] = useState<FeeItemView | null>(null);
  const [selectedFeeForReceipt, setSelectedFeeForReceipt] = useState<FeeItemView | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<RelatedNotice | null>(null);
  const [showPaymentGuideModal, setShowPaymentGuideModal] = useState<boolean>(false);
  const [showReceiptTemplateModal, setShowReceiptTemplateModal] = useState<boolean>(false);
  const [showContactAccountantModal, setShowContactAccountantModal] = useState<boolean>(false);
  const [showExemptionModal, setShowExemptionModal] = useState<boolean>(false);
  const [showVideoGuideModal, setShowVideoGuideModal] = useState<boolean>(false);

  // Page tabs, filter & FAQ state
  const [activeTab, setActiveTab] = useState<'fees' | 'history'>('fees');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Exemption Requests (Nghị định 81/2021/NĐ-CP)
  const [exemptionRequests, setExemptionRequests] = useState<StudentFeeExemptionRequest[]>([]);
  const [isLoadingExemptions, setIsLoadingExemptions] = useState<boolean>(false);
  const [showNewExemptionForm, setShowNewExemptionForm] = useState<boolean>(false);
  const [isSubmittingExemption, setIsSubmittingExemption] = useState<boolean>(false);
  const [isUploadingExemptionFile, setIsUploadingExemptionFile] = useState<boolean>(false);
  const [exemptionUploadError, setExemptionUploadError] = useState<string | null>(null);
  const [exemptionFormData, setExemptionFormData] = useState<CreateFeeExemptionInput>({
    policyType: 'mien_100',
    policyTypeName: 'Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)',
    discountPercentage: 100,
    academicYear: '2025 – 2026',
    semester: 'Học kỳ I',
    categoryCode: 'HOC_PHI',
    reason: '',
    attachmentFileName: '',
    attachmentUrl: ''
  });

  // Copy feedback
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [paymentSuccessAlert, setPaymentSuccessAlert] = useState<string | null>(null);

  // Dynamic VietQR & Real-time Auto Reconciliation Session
  const [isLoadingFees, setIsLoadingFees] = useState<boolean>(true);
  const [paymentSession, setPaymentSession] = useState<CreatePaymentResponse | null>(null);
  const [isCreatingPayment, setIsCreatingPayment] = useState<boolean>(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState<boolean>(false);
  const [qrViewMode, setQrViewMode] = useState<'qr_only' | 'card'>('qr_only');

  // Fee items dataset according to academic year & semester
  const [feeItems, setFeeItems] = useState<FeeItemView[]>([
    {
      id: 'fee-01',
      title: 'Bảo hiểm y tế',
      dueDate: '15/10/2025',
      amount: 850000,
      amountFormatted: '850.000đ',
      status: 'paid',
      statusText: 'Đã thanh toán',
      category: 'insurance',
      receiptCode: 'BL-2025-10-8542',
      paidAt: '14/10/2025 – 09:30',
      description: 'Bảo hiểm y tế học sinh bắt buộc 12 tháng năm học 2025 – 2026 theo quy định của BHXH Việt Nam.'
    },
    {
      id: 'fee-02',
      title: 'Khoản dịch vụ theo quy định',
      dueDate: '20/11/2025',
      amount: 350000,
      amountFormatted: '350.000đ',
      status: 'unpaid',
      statusText: 'Chưa thanh toán',
      category: 'service',
      description: 'Học phẩm kiểm tra định kỳ, ứng dụng sổ liên lạc điện tử SOMS và vệ sinh môi trường học đường HKI.'
    },
    {
      id: 'fee-03',
      title: 'Hoạt động trải nghiệm, hướng nghiệp',
      dueDate: '30/11/2025',
      amount: 200000,
      amountFormatted: '200.000đ',
      status: 'pending',
      statusText: 'Chưa đến hạn',
      category: 'activity',
      description: 'Kinh phí tổ chức chương trình trải nghiệm thực tế và tư vấn hướng nghiệp Khối 11 tại Trung tâm Khởi nghiệp.'
    }
  ]);

  // Helper to load or refresh fees from backend database (with minimum 320ms smooth skeleton)
  const reloadFees = () => {
    setIsLoadingFees(true);
    const start = Date.now();
    studentApi.getFees(academicYear, semester).then((res) => {
      if (res && res.feeItems && res.feeItems.length > 0) {
        const mapped: FeeItemView[] = res.feeItems.map((item) => ({
          id: item.id,
          title: item.title,
          dueDate: item.dueDateFormatted || (item.dueDate ? new Date(item.dueDate).toLocaleDateString('vi-VN') : ''),
          amount: item.finalAmount ?? item.amount,
          originalAmount: item.amount,
          discountAmount: item.discount ?? 0,
          discountReason: item.discountReason,
          amountFormatted: item.amountFormatted || `${(item.finalAmount ?? item.amount).toLocaleString('vi-VN')}đ`,
          status: item.status === 'paid' ? 'paid' : item.status === 'pending' ? 'pending' : 'unpaid',
          statusText: item.statusTextVi || (item.status === 'paid' ? 'Đã thanh toán' : item.status === 'pending' ? 'Chưa đến hạn' : 'Chưa thanh toán'),
          category: (item.category as 'insurance' | 'service' | 'activity' | 'tuition') || 'service',
          receiptCode: item.receiptCode,
          paidAt: item.paidAtFormatted || (item.paidAt ? new Date(item.paidAt).toLocaleString('vi-VN') : undefined),
          description: item.description
        }));
        setFeeItems(mapped);
      }
    }).catch(() => {}).finally(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 320 - elapsed);
      setTimeout(() => setIsLoadingFees(false), remaining);
    });
  };

  // Load backend database records according to selected academicYear & semester
  useEffect(() => {
    reloadFees();
  }, [academicYear, semester]);

  // Real-time polling payment status when payment modal is active
  useEffect(() => {
    let pollInterval: any = null;
    let isCancelled = false;

    if (selectedFeeForPayment) {
      setIsCreatingPayment(true);
      studentApi.createPayment([selectedFeeForPayment.id]).then((session) => {
        if (!isCancelled) {
          setPaymentSession(session);
          setIsCreatingPayment(false);

          // Tự động kiểm tra trạng thái gạch nợ mỗi 2.5 giây
          pollInterval = setInterval(() => {
            studentApi.getPaymentStatus(session.transactionId).then((status) => {
              if (status && status.status === 'completed') {
                clearInterval(pollInterval);
                setSelectedFeeForPayment(null);
                setPaymentSession(null);
                setPaymentSuccessAlert('Đã tự động xác nhận chuyển khoản ngân hàng thành công! Biên lai điện tử đã phát hành.');
                reloadFees();
                setTimeout(() => setPaymentSuccessAlert(null), 5000);
              }
            }).catch(() => {});
          }, 2500);
        }
      }).catch(() => {
        if (!isCancelled) setIsCreatingPayment(false);
      });
    } else {
      setPaymentSession(null);
    }

    return () => {
      isCancelled = true;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [selectedFeeForPayment]);

  // Handle switching year & semester
  const handleYearChange = (year: string) => {
    setAcademicYear(year);
    setShowYearDropdown(false);
    updateDataset(year, semester);
  };

  const handleSemesterChange = (sem: string) => {
    setSemester(sem);
    setShowSemDropdown(false);
    updateDataset(academicYear, sem);
  };

  const updateDataset = (yr: string, sem: string) => {
    if (yr === '2025 – 2026' && sem === 'Học kỳ I') {
      setFeeItems([
        {
          id: 'fee-01',
          title: 'Bảo hiểm y tế',
          dueDate: '15/10/2025',
          amount: 850000,
          amountFormatted: '850.000đ',
          status: 'paid',
          statusText: 'Đã thanh toán',
          category: 'insurance',
          receiptCode: 'BL-2025-10-8542',
          paidAt: '14/10/2025 – 09:30',
          description: 'Bảo hiểm y tế học sinh bắt buộc 12 tháng năm học 2025 – 2026 theo quy định của BHXH Việt Nam.'
        },
        {
          id: 'fee-02',
          title: 'Khoản dịch vụ theo quy định',
          dueDate: '20/11/2025',
          amount: 350000,
          amountFormatted: '350.000đ',
          status: 'unpaid',
          statusText: 'Chưa thanh toán',
          category: 'service',
          description: 'Học phẩm kiểm tra định kỳ, ứng dụng sổ liên lạc điện tử SOMS và vệ sinh môi trường học đường HKI.'
        },
        {
          id: 'fee-03',
          title: 'Hoạt động trải nghiệm, hướng nghiệp',
          dueDate: '30/11/2025',
          amount: 200000,
          amountFormatted: '200.000đ',
          status: 'pending',
          statusText: 'Chưa đến hạn',
          category: 'activity',
          description: 'Kinh phí tổ chức chương trình trải nghiệm thực tế và tư vấn hướng nghiệp Khối 11 tại Trung tâm Khởi nghiệp.'
        }
      ]);
    } else if (yr === '2025 – 2026' && sem === 'Học kỳ II') {
      setFeeItems([
        {
          id: 'fee-04',
          title: 'Học phí chính khóa HKII',
          dueDate: '15/02/2026',
          amount: 1800000,
          amountFormatted: '1.800.000đ',
          status: 'unpaid',
          statusText: 'Chưa thanh toán',
          category: 'tuition',
          description: 'Học phí chính khóa học kỳ II năm học 2025 – 2026 khối THPT công lập.'
        },
        {
          id: 'fee-05',
          title: 'Học phẩm chuyên đề HKII',
          dueDate: '25/02/2026',
          amount: 250000,
          amountFormatted: '250.000đ',
          status: 'pending',
          statusText: 'Chưa đến hạn',
          category: 'service',
          description: 'Tài liệu học tập và học cụ chuyên đề nâng cao học kỳ II.'
        }
      ]);
    } else {
      // 2024 - 2025 (Completed)
      setFeeItems([
        {
          id: 'fee-10',
          title: 'Học phí toàn phần năm học 2024 – 2025',
          dueDate: '15/10/2024',
          amount: 2450000,
          amountFormatted: '2.450.000đ',
          status: 'paid',
          statusText: 'Đã thanh toán',
          category: 'tuition',
          receiptCode: 'BL-2024-09-1123',
          paidAt: '12/10/2024 – 14:15',
          description: 'Toàn bộ các khoản học phí và dịch vụ lớp 10 năm học 2024 – 2025.'
        }
      ]);
    }
  };

  // KPI Calculations
  const totalPayable = feeItems.reduce((acc, curr) => acc + curr.amount, 0);
  const totalPaid = feeItems.filter(f => f.status === 'paid').reduce((acc, curr) => acc + curr.amount, 0);
  const remainingBalance = feeItems.filter(f => f.status !== 'paid').reduce((acc, curr) => acc + curr.amount, 0);
  const dueNowBalance = feeItems.filter(f => f.status === 'unpaid').reduce((acc, curr) => acc + curr.amount, 0);
  const completionPct = totalPayable > 0 ? Math.min(100, Math.round((totalPaid / totalPayable) * 100)) : 100;
  const firstUnpaidFee = feeItems.find(f => f.status === 'unpaid');
  const paidFees = feeItems.filter(f => f.status === 'paid');
  const filteredFeeItems = feeItems.filter(f => {
    if (statusFilter === 'unpaid') return f.status !== 'paid';
    if (statusFilter === 'paid') return f.status === 'paid';
    return true;
  });

  const formatVND = (num: number) => {
    return num.toLocaleString('vi-VN') + 'đ';
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Confirm payment: if PayOS real mode -> verify real bank transaction status; else fallback simulation
  const handleConfirmPayment = async (_feeId: string) => {
    if (!paymentSession) return;
    setIsConfirmingPayment(true);
    try {
      if (paymentSession.provider === 'payos') {
        const st = await studentApi.getPaymentStatus(paymentSession.transactionId);
        if (st.status === 'completed') {
          setSelectedFeeForPayment(null);
          setPaymentSession(null);
          setPaymentSuccessAlert(`Thanh toán PayOS thành công! Biên lai ${st.receiptCode || ''} đã được phát hành.`);
          reloadFees();
          setTimeout(() => setPaymentSuccessAlert(null), 6000);
        } else {
          setPaymentSuccessAlert('Chưa ghi nhận tiền vào từ PayOS/Ngân hàng. Vui lòng quét mã QR chuyển đúng số tiền & nội dung rồi thử lại sau 3–5 giây.');
          setTimeout(() => setPaymentSuccessAlert(null), 5000);
        }
        return;
      }

      await studentApi.simulateConfirmPayment(paymentSession.transactionId);
      setSelectedFeeForPayment(null);
      setPaymentSession(null);
      setPaymentSuccessAlert('Đã ghi nhận thanh toán thành công! Biên lai điện tử đã được phát hành.');
      reloadFees();
      setTimeout(() => setPaymentSuccessAlert(null), 5000);
    } catch (err: any) {
      setPaymentSuccessAlert(err?.message || 'Không thể kiểm tra trạng thái giao dịch lúc này. Vui lòng thử lại sau vài giây.');
      setTimeout(() => setPaymentSuccessAlert(null), 5000);
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  const loadExemptions = async () => {
    setIsLoadingExemptions(true);
    try {
      const list = await studentApi.getFeeExemptions();
      setExemptionRequests(list || []);
    } catch {
      // Fallback
      setExemptionRequests([
        {
          id: '40000000-0000-0000-0000-000000000001',
          studentId: '11111111-1111-1111-1111-111111111111',
          studentName: 'Nguyễn Minh Anh',
          studentCode: 'HS230145',
          className: '11A1',
          academicYear: '2025 – 2026',
          semester: 'Học kỳ I',
          categoryCode: 'HOC_PHI',
          policyType: 'mien_100',
          policyTypeName: 'Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)',
          discountPercentage: 100,
          reason: 'Đối tượng chính sách con thương binh 1/4 theo Khoản 1 Điều 15 Nghị định 81/2021/NĐ-CP.',
          attachmentUrl: 'https://soms.edu.vn/storage/exemptions/HS230145_minh_chung.pdf',
          attachmentFileName: 'Giay_xac_nhan_con_thuong_binh_2025.pdf',
          status: 'approved',
          statusTextVi: 'Đã phê duyệt miễn giảm 100%',
          reviewedBy: 'Nguyễn Văn Tuấn (Kế toán trưởng)',
          reviewedAtFormatted: '10/09/2025 – 08:30',
          reviewNotes: 'Hồ sơ đầy đủ thẻ thương binh và giấy xác nhận phòng LĐ-TB&XH quận Cầu Giấy. Chấp thuận miễn giảm 100% học phí chính khóa.',
          approvedDiscountAmount: 1500000,
          approvedDiscountAmountFormatted: '1.500.000đ',
          createdAt: new Date().toISOString(),
          createdAtFormatted: '05/09/2025 – 14:00'
        }
      ]);
    } finally {
      setIsLoadingExemptions(false);
    }
  };

  const handleOpenExemptions = () => {
    setShowExemptionModal(true);
    loadExemptions();
  };

  const handleExemptionFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExemptionUploadError(null);

    if (file.size > 5 * 1024 * 1024) {
      setExemptionUploadError('Kích thước tệp vượt quá 5MB.');
      return;
    }

    setIsUploadingExemptionFile(true);
    try {
      const uploaded = await studentApi.uploadFeeExemptionAttachment(file);
      setExemptionFormData(prev => ({
        ...prev,
        attachmentFileName: uploaded.attachmentFileName,
        attachmentUrl: uploaded.attachmentUrl
      }));
    } catch (err: any) {
      setExemptionUploadError(err?.message || 'Không thể tải tệp lên máy chủ.');
    } finally {
      setIsUploadingExemptionFile(false);
    }
  };

  const handleSubmitExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exemptionFormData.reason.trim()) {
      alert('Vui lòng nhập rõ lý do và căn cứ chính sách theo Nghị định 81/2021/NĐ-CP');
      return;
    }
    setIsSubmittingExemption(true);
    try {
      await studentApi.createFeeExemption(exemptionFormData);
      setShowNewExemptionForm(false);
      setExemptionFormData(prev => ({
        ...prev,
        reason: '',
        attachmentFileName: '',
        attachmentUrl: ''
      }));
      await loadExemptions();
      setPaymentSuccessAlert('Đã gửi hồ sơ đề nghị miễn giảm học phí NĐ 81 thành công! Hồ sơ đang chờ phòng Kế toán duyệt.');
      setTimeout(() => setPaymentSuccessAlert(null), 5000);
    } catch {
      alert('Không thể gửi hồ sơ miễn giảm lúc này. Vui lòng thử lại.');
    } finally {
      setIsSubmittingExemption(false);
    }
  };

  const handleSimulateApproveExemption = async (requestId: string) => {
    try {
      await studentApi.reviewFeeExemption(requestId, {
        approve: true,
        reviewerName: 'Nguyễn Văn Tuấn (Kế toán trưởng)',
        reviewNotes: 'Đã kiểm tra hồ sơ thực tế. Chấp thuận miễn giảm theo Nghị định 81/2021/NĐ-CP.'
      });
      await loadExemptions();
      reloadFees();
      setPaymentSuccessAlert('Đã phê duyệt hồ sơ miễn giảm! Công nợ học phí đã được tự động giảm trừ vào số dư.');
      setTimeout(() => setPaymentSuccessAlert(null), 5000);
    } catch {
      alert('Không thể duyệt hồ sơ.');
    }
  };

  const handlePrintReceipt = (receiptCode?: string) => {
    const code = receiptCode || selectedFeeForReceipt?.receiptCode || 'BL-2025-10-8542';
    const printUrl = `http://localhost:5062/api/student/fees/receipts/${encodeURIComponent(code)}/print`;
    window.open(printUrl, '_blank', 'width=920,height=960,scrollbars=yes,status=no,toolbar=no');
  };

  return (
    <div className="space-y-5 pb-12 select-none">
      {isLoadingFees && <div className="top-loading-bar" />}
      {/* Success toast notification */}
      {paymentSuccessAlert && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold">{paymentSuccessAlert}</span>
          <button onClick={() => setPaymentSuccessAlert(null)} className="p-1 hover:bg-emerald-700 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Top Header Banner matching exact mockup media_1794155163802_808b55b0.jpg */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 relative z-10 max-w-2xl">
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <Wallet className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Khoản thu
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
              Theo dõi các khoản thu, tình trạng thanh toán và biên nhận của bạn.
            </p>
          </div>
        </div>

        {/* 3D Wallet & Coins Illustration matching mockup visual */}
        <div className="hidden md:flex items-center justify-end relative z-10 shrink-0 pr-4">
          <div className="relative w-44 h-24 flex items-center justify-center">
            {/* Soft background foliage glow */}
            <div className="absolute right-3 -bottom-1 w-24 h-16 bg-emerald-400/20 rounded-full blur-xl pointer-events-none" />
            <div className="absolute left-6 top-1 w-20 h-16 bg-blue-400/20 rounded-full blur-lg pointer-events-none" />

            {/* SVG 3D Wallet Illustration */}
            <svg viewBox="0 0 180 100" className="w-40 h-24 overflow-visible drop-shadow-sm">
              <defs>
                <linearGradient id="walletGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1D4ED8" />
                </linearGradient>
                <linearGradient id="walletTopGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#1E40AF" />
                </linearGradient>
                <linearGradient id="coinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FCD34D" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>

              {/* Green Leaves at background */}
              <path d="M120 70 C140 50, 165 60, 160 80 C145 85, 130 80, 120 70 Z" fill="url(#leafGrad)" opacity="0.85" />
              <path d="M15 75 C0 55, 10 40, 25 50 C25 65, 20 70, 15 75 Z" fill="url(#leafGrad)" opacity="0.75" />

              {/* Blue Wallet Base */}
              <rect x="75" y="24" width="76" height="54" rx="10" fill="url(#walletGrad)" />
              <rect x="80" y="16" width="66" height="14" rx="5" fill="url(#walletTopGrad)" />
              {/* Wallet clasp */}
              <rect x="135" y="42" width="18" height="18" rx="6" fill="#FBBF24" />
              <circle cx="144" cy="51" r="3" fill="#B45309" />

              {/* Golden Coins Stack at front */}
              {/* Coin 1 */}
              <ellipse cx="58" cy="74" rx="15" ry="6" fill="#D97706" />
              <rect x="43" y="70" width="30" height="4" fill="url(#coinGrad)" />
              <ellipse cx="58" cy="70" rx="15" ry="6" fill="url(#coinGrad)" />
              {/* Coin 2 */}
              <ellipse cx="58" cy="64" rx="15" ry="6" fill="#D97706" />
              <rect x="43" y="60" width="30" height="4" fill="url(#coinGrad)" />
              <ellipse cx="58" cy="60" rx="15" ry="6" fill="url(#coinGrad)" />
              {/* Coin 3 */}
              <ellipse cx="58" cy="54" rx="15" ry="6" fill="#D97706" />
              <rect x="43" y="50" width="30" height="4" fill="url(#coinGrad)" />
              <ellipse cx="58" cy="50" rx="15" ry="6" fill="url(#coinGrad)" />

              {/* Higher coin stack */}
              <ellipse cx="40" cy="78" rx="14" ry="5.5" fill="#D97706" />
              <rect x="26" y="74" width="28" height="4" fill="url(#coinGrad)" />
              <ellipse cx="40" cy="74" rx="14" ry="5.5" fill="url(#coinGrad)" />
              <ellipse cx="40" cy="69" rx="14" ry="5.5" fill="#D97706" />
              <rect x="26" y="65" width="28" height="4" fill="url(#coinGrad)" />
              <ellipse cx="40" cy="65" rx="14" ry="5.5" fill="url(#coinGrad)" />
            </svg>
          </div>
        </div>
      </div>

      {/* 2. Filter Pills: Năm học & Học kỳ matching mockup */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Dropdown 1: Năm học */}
        <div className="relative">
          <button
            type="button"
            onClick={() => { setShowYearDropdown(!showYearDropdown); setShowSemDropdown(false); }}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-slate-200/90 text-xs font-bold text-slate-800 shadow-2xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-blue-600" />
            <span>Năm học {academicYear}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          </button>

          {showYearDropdown && (
            <div className="absolute left-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-lg border border-slate-200/90 p-1.5 z-30 animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => handleYearChange('2025 – 2026')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${academicYear === '2025 – 2026' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Năm học 2025 – 2026 (Khối 11)</span>
                {academicYear === '2025 – 2026' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={() => handleYearChange('2024 – 2025')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${academicYear === '2024 – 2025' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Năm học 2024 – 2025 (Khối 10)</span>
                {academicYear === '2024 – 2025' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={() => handleYearChange('2026 – 2027')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${academicYear === '2026 – 2027' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Năm học 2026 – 2027 (Khối 12)</span>
                {academicYear === '2026 – 2027' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
            </div>
          )}
        </div>

        {/* Dropdown 2: Học kỳ */}
        <div className="relative">
          <button
            type="button"
            onClick={() => { setShowSemDropdown(!showSemDropdown); setShowYearDropdown(false); }}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-slate-200/90 text-xs font-bold text-slate-800 shadow-2xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
          >
            <span>{semester}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
          </button>

          {showSemDropdown && (
            <div className="absolute left-0 top-full mt-1.5 w-44 bg-white rounded-xl shadow-lg border border-slate-200/90 p-1.5 z-30 animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => handleSemesterChange('Học kỳ I')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${semester === 'Học kỳ I' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Học kỳ I</span>
                {semester === 'Học kỳ I' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={() => handleSemesterChange('Học kỳ II')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${semester === 'Học kỳ II' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Học kỳ II</span>
                {semester === 'Học kỳ II' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
              <button
                type="button"
                onClick={() => handleSemesterChange('Cả năm')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left ${semester === 'Cả năm' ? 'bg-blue-50 text-blue-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span>Cả năm</span>
                {semester === 'Cả năm' && <Check className="w-3.5 h-3.5 text-blue-600" />}
              </button>
            </div>
          )}
        </div>

        {/* Nút Hồ sơ miễn giảm theo Nghị định 81/2021 */}
        <button
          type="button"
          onClick={handleOpenExemptions}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 rounded-full border border-amber-200/90 text-xs font-bold text-amber-800 shadow-2xs transition-all cursor-pointer ml-auto"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          <span>Hồ sơ miễn giảm chính sách (NĐ 81)</span>
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
        </button>
      </div>

      {/* 3. Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT COLUMN: KPI Cards + Danh sách khoản thu (Cols 1 - 8) */}
        <div className="lg:col-span-8 space-y-5">
          {/* 3 KPI Summary Cards matching exact colors & amounts in mockup */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Card 1: Tổng phải nộp (1.200.000đ) */}
            <div className="bg-[#F0F6FF] rounded-2xl border border-blue-100/90 p-4 sm:p-5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-600 leading-tight">Tổng phải nộp</div>
                <div className="text-lg sm:text-xl font-black text-[#1877F2] tracking-tight mt-0.5 truncate">
                  {formatVND(totalPayable)}
                </div>
              </div>
            </div>

            {/* Card 2: Đã thanh toán (850.000đ) */}
            <div className="bg-[#F0FDF4] rounded-2xl border border-emerald-100/90 p-4 sm:p-5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-600 leading-tight">Đã thanh toán</div>
                <div className="text-lg sm:text-xl font-black text-emerald-600 tracking-tight mt-0.5 truncate">
                  {formatVND(totalPaid)}
                </div>
              </div>
            </div>

            {/* Card 3: Còn phải nộp (Bao gồm cả khoản chưa đến hạn để khớp tổng) */}
            <div className="bg-[#FFFBEB] rounded-2xl border border-amber-100/90 p-4 sm:p-5 flex items-center gap-3.5 shadow-2xs">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-600 leading-tight">Còn phải nộp</div>
                <div className="text-lg sm:text-xl font-black text-amber-600 tracking-tight mt-0.5 truncate">
                  {formatVND(remainingBalance)}
                </div>
                {dueNowBalance !== remainingBalance && (
                  <div className="text-[11px] font-semibold text-amber-700/80 mt-0.5 truncate">
                    Đến hạn nộp: {formatVND(dueNowBalance)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Completion Progress Bar & Official School Bank Verification Strip */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700">
                Tiến độ hoàn thành nghĩa vụ tài chính ({semester})
              </span>
              <span className="font-black text-[#1877F2]">{completionPct}%</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 min-w-0">
                <Landmark className="w-3.5 h-3.5 text-[#0B4F8A] shrink-0" />
                <span>
                  Tài khoản thụ hưởng chính thức: <strong className="text-slate-900">Trường THPT Chuyên “Học Lại”</strong> • Vietcombank <strong className="font-mono text-slate-900">1029384756</strong> • MST: <strong>010048293</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('1029384756', 'school_stk')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedField === 'school_stk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedField === 'school_stk' ? 'Đã chép STK' : 'Sao chép STK'}</span>
              </button>
            </div>
          </div>

          {/* Urgency Banner if there is an unpaid item */}
          {firstUnpaidFee && (
            <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Bạn có khoản <strong>{firstUnpaidFee.title}</strong> ({firstUnpaidFee.amountFormatted}) cần hoàn tất trước ngày <strong>{firstUnpaidFee.dueDate}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFeeForPayment(firstUnpaidFee)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-2xs cursor-pointer shrink-0"
              >
                Thanh toán ngay
              </button>
            </div>
          )}

          {/* Block: Tabs + Status Filter + Danh sách khoản thu */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('fees')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'fees'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Khoản thu ({feeItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'history'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Lịch sử &amp; Biên lai ({paidFees.length})</span>
                </button>
              </div>

              {activeTab === 'fees' && (
                <div className="flex items-center gap-1.5">
                  {(['all', 'unpaid', 'paid'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                        statusFilter === st
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st === 'all' ? 'Tất cả' : st === 'unpaid' ? 'Chưa nộp' : 'Đã nộp'}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeTab === 'fees' ? (
              isLoadingFees ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((sk) => (
                    <div key={sk} className="p-4 sm:p-4.5 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
                        <div className="space-y-2">
                          <div className="h-4 w-48 rounded skeleton-shimmer" />
                          <div className="h-3 w-32 rounded skeleton-shimmer" />
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-5 w-20 rounded skeleton-shimmer" />
                        <div className="h-8 w-28 rounded-xl skeleton-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
              <div className="space-y-2.5">
                {filteredFeeItems.map((fee, idx) => {
                  const isPaid = fee.status === 'paid';
                  const isUnpaid = fee.status === 'unpaid';
                  const hasDiscount = (fee.discountAmount ?? 0) > 0 && (fee.originalAmount ?? 0) > fee.amount;
                  const typeLabel =
                    fee.category === 'insurance' || fee.category === 'tuition'
                      ? 'Bắt buộc theo quy định'
                      : fee.category === 'service'
                      ? 'Dịch vụ quy định'
                      : 'Tự nguyện thỏa thuận';

                  return (
                    <div
                      key={fee.id}
                      style={{ animationDelay: `${idx * 90}ms` }}
                      onClick={() => {
                        if (isPaid) {
                          setSelectedFeeForReceipt(fee);
                        } else {
                          setSelectedFeeForPayment(fee);
                        }
                      }}
                      className="p-4 sm:p-4.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md hover:-translate-y-0.5 hover:border-blue-300 transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group animate-fade-up"
                    >
                      {/* Left: Icon + Title + Badges + DueDate */}
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                            fee.category === 'insurance'
                              ? 'bg-blue-50 text-blue-600 border-blue-100'
                              : fee.category === 'service'
                              ? 'bg-sky-50 text-sky-600 border-sky-100'
                              : 'bg-cyan-50 text-cyan-600 border-cyan-100'
                          }`}
                        >
                          {fee.category === 'insurance' && <ShieldPlus className="w-5 h-5" />}
                          {fee.category === 'service' && <GraduationCap className="w-5 h-5" />}
                          {fee.category === 'activity' && <BookOpen className="w-5 h-5" />}
                          {fee.category === 'tuition' && <Wallet className="w-5 h-5" />}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                              {fee.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                fee.category === 'activity'
                                  ? 'bg-purple-50 text-purple-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {typeLabel}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>Hạn nộp: {fee.dueDate}</span>
                            </span>
                            {hasDiscount && (
                              <span className="text-[11px] text-emerald-700 font-semibold">
                                &bull; Đã giảm {formatVND(fee.discountAmount!)} (NĐ 81)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Amount + Status Badge + Explicit Action Button */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div className="text-left sm:text-right">
                          {hasDiscount && (
                            <div className="text-[11px] text-slate-400 line-through">
                              {formatVND(fee.originalAmount!)}
                            </div>
                          )}
                          <div className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                            {fee.amountFormatted}
                          </div>
                        </div>

                        {isPaid ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFeeForReceipt(fee);
                            }}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Xem biên lai</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedFeeForPayment(fee);
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                              isUnpaid
                                ? 'bg-[#1877F2] hover:bg-blue-700 text-white'
                                : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                            }`}
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>{isUnpaid ? 'Thanh toán ngay' : 'Nộp trước hạn'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              )
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100">
                {paidFees.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Chưa có giao dịch hoặc biên lai nào trong học kỳ này.
                  </div>
                ) : (
                  paidFees.map((fee) => (
                    <div key={fee.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{fee.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Mã biên lai: <strong className="font-mono text-slate-700">{fee.receiptCode || 'BL-2025-10-8542'}</strong> &bull; Thanh toán lúc: {fee.paidAt || '14/10/2025'}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-emerald-600 text-sm">{fee.amountFormatted}</span>
                        <button
                          type="button"
                          onClick={() => handlePrintReceipt(fee.receiptCode)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>In biên lai</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Trung tâm Hướng dẫn, Video & Liên hệ Trực tiếp Phòng Kế toán (Cols 9 - 12) */}
        <div className="lg:col-span-4 space-y-4">

          {/* Widget 1: Hướng dẫn thanh toán chi tiết + Video + FAQ */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>Hướng dẫn thanh toán an toàn</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPaymentGuideModal(true)}
                className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Chi tiết
              </button>
            </div>

            {/* 3 Clear Steps */}
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                <div className="text-slate-600">
                  Bấm <strong className="text-slate-800">Thanh toán ngay</strong> tại khoản thu cần đóng để mở mã VietQR.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                <div className="text-slate-600">
                  Mở App Ngân hàng quét QR, kiểm tra đúng tên <strong className="text-slate-800">TRƯỜNG THPT CHUYÊN “HỌC LẠI”</strong> và giữ nguyên nội dung <span className="font-mono font-bold text-blue-700">SOMS...</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                <div className="text-slate-600">
                  Hệ thống tự động gạch nợ sau 1–5 giây và phát hành <strong className="text-slate-800">Biên lai điện tử</strong>.
                </div>
              </div>
            </div>

            {/* Video Hướng dẫn Button */}
            <button
              type="button"
              onClick={() => setShowVideoGuideModal(true)}
              className="w-full p-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center justify-between gap-2 shadow-xs transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <PlayCircle className="w-5 h-5 shrink-0" />
                <div className="text-left">
                  <div className="text-xs font-bold">Xem Video hướng dẫn nộp tiền</div>
                  <div className="text-[10px] text-blue-100">Thời lượng 1 phút 45 giây • Dành cho Phụ huynh</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>

            {/* Quick FAQ */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
                <span>Xử lý sự cố thường gặp</span>
              </div>
              {[
                {
                  q: 'Chuyển khoản nhầm nội dung hoặc thiếu tiền?',
                  a: 'Chụp ảnh biên lai chuyển khoản ngân hàng và gửi ngay qua Zalo hoặc Email Phòng Kế toán bên dưới để được đối soát thủ công trong 15 phút.'
                },
                {
                  q: 'Đã trừ tiền nhưng chưa thấy gạch nợ?',
                  a: 'Vui lòng chờ 1–3 phút để ngân hàng đồng bộ. Nếu vẫn chưa cập nhật, liên hệ Hotline Kế toán kèm mã giao dịch.'
                }
              ].map((faq, idx) => (
                <div key={idx} className="rounded-xl bg-slate-50 border border-slate-100 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                    className="w-full px-3 py-2 text-left text-[11.5px] font-bold text-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${openFaqIndex === idx ? 'rotate-180' : ''}`} />
                  </button>
                  {openFaqIndex === idx && (
                    <div className="px-3 pb-2.5 text-[11px] text-slate-600 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Widget 2: Liên hệ trực tiếp Phòng Tài vụ – Kế toán (Zalo, Email, Hotline) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Headphones className="w-4 h-4 text-blue-600" />
              <span>Liên hệ Phòng Tài vụ – Kế toán</span>
            </h3>

            <div className="grid grid-cols-1 gap-2 text-xs">
              <a
                href="https://zalo.me/02438551234"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-sky-900 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-sky-600 shrink-0" />
                  <div>
                    <div className="font-bold">Zalo Hỗ trợ Kế toán</div>
                    <div className="text-[11px] text-sky-700">Gửi ảnh UNC / Giải đáp nhanh</div>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
              </a>

              <a
                href="mailto:ketoan@nguyentrai.edu.vn"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-800 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold">Email Phòng Kế toán</div>
                    <div className="text-[11px] text-slate-500 truncate">ketoan@nguyentrai.edu.vn</div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </a>

              <a
                href="tel:02438551234"
                className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-900 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-bold">Hotline: 024 3855 1234</div>
                    <div className="text-[11px] text-emerald-700">07:30 – 11:30 &amp; 13:30 – 17:00 (T2–T6)</div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
              </a>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              {/* Xem mẫu biên nhận */}
              <button
                type="button"
                onClick={() => setShowReceiptTemplateModal(true)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-blue-600">
                    Xem mẫu biên nhận điện tử
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
              </button>

              {/* Hồ sơ miễn giảm chính sách (NĐ 81) */}
              <button
                type="button"
                onClick={handleOpenExemptions}
                className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-amber-50/70 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-amber-700">
                    Hồ sơ miễn giảm chính sách (NĐ 81)
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-amber-600" />
              </button>

              {/* Thông tin văn phòng tài vụ */}
              <button
                type="button"
                onClick={() => setShowContactAccountantModal(true)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-all text-left group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Building className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-blue-600">
                    Địa chỉ nộp trực tiếp (Phòng 104 – Nhà A)
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: THANH TOÁN KHOẢN THU (VietQR & Chuyển khoản ngân hàng) */}
      {/* ========================================================================= */}
      {selectedFeeForPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl sm:max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setSelectedFeeForPayment(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-black text-slate-900">Chi tiết &amp; Thanh toán</h3>
                <p className="text-xs text-slate-500 truncate">{selectedFeeForPayment.title}</p>
              </div>
            </div>

            {/* Amount Box */}
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 mb-5 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">Số tiền cần thanh toán</div>
                <div className="text-2xl font-black text-[#1877F2] mt-0.5">{selectedFeeForPayment.amountFormatted}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500 font-medium">Hạn thanh toán</div>
                <div className="text-xs font-bold text-rose-600 mt-0.5">{selectedFeeForPayment.dueDate}</div>
              </div>
            </div>

            {/* QR Code + Bank Details */}
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 mb-5">
              <div className="text-xs font-bold text-slate-800 mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-blue-600" />
                  <span>Quét mã VietQR chuyển khoản 24/7 (Napas 247)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQrViewMode(qrViewMode === 'qr_only' ? 'card' : 'qr_only')}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-white hover:bg-blue-50 px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                  >
                    {qrViewMode === 'qr_only' ? 'Xem thẻ đầy đủ' : 'Xem mã QR gọn'}
                  </button>
                  {paymentSession && (
                    <span className="text-[11px] font-mono bg-blue-100/70 text-blue-700 px-2 py-0.5 rounded font-bold">
                      #{paymentSession.orderCode}
                    </span>
                  )}
                </div>
              </div>

              {/* View 1: Premium VietQR Card side-by-side with bank info */}
              {qrViewMode === 'qr_only' ? (
                <div className="flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
                  {/* Premium Framed VietQR Card */}
                  <div className="w-52 sm:w-56 shrink-0 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 p-[1.5px] shadow-lg shadow-blue-500/15">
                    <div className="bg-white rounded-[14.5px] overflow-hidden flex flex-col h-full">
                      {/* Card Header Strip */}
                      <div className="bg-gradient-to-r from-blue-50 via-indigo-50/70 to-sky-50 px-3 py-1.5 border-b border-blue-100/80 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-tight text-blue-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          VietQR
                        </span>
                        <span className="text-[9px] font-bold tracking-wider uppercase text-indigo-600/80">
                          napas 247
                        </span>
                      </div>

                      {/* QR Stage with Scanner Brackets */}
                      <div className="p-3.5 flex-1 flex items-center justify-center bg-white">
                        {isCreatingPayment ? (
                          <div className="w-36 h-36 flex flex-col items-center justify-center text-slate-400">
                            <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2" />
                            <span className="text-[11px] font-medium text-slate-500">Đang tạo VietQR...</span>
                          </div>
                        ) : paymentSession?.qrCodeUrl ? (
                          <div className="relative p-2.5 bg-white rounded-xl">
                            {/* 4 Corner Scanner Brackets */}
                            <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-[2.5px] border-l-[2.5px] border-blue-600 rounded-tl-lg" />
                            <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-[2.5px] border-r-[2.5px] border-blue-600 rounded-tr-lg" />
                            <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-[2.5px] border-l-[2.5px] border-blue-600 rounded-bl-lg" />
                            <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-[2.5px] border-r-[2.5px] border-blue-600 rounded-br-lg" />
                            <img
                              src={paymentSession.qrCodeUrl}
                              alt="Mã VietQR Napas 247"
                              className="w-36 h-36 object-contain rounded-md"
                            />
                          </div>
                        ) : (
                          <div className="w-36 h-36 bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1.5">
                            <QrCode className="w-10 h-10 text-slate-300" />
                            <span className="text-[10px] font-medium">Không tải được QR</span>
                          </div>
                        )}
                      </div>

                      {/* Card Footer Strip */}
                      <div className="bg-slate-50/90 border-t border-slate-100 px-3 py-1.5 flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-600 truncate max-w-[110px]">
                          {paymentSession?.bankName || 'PayOS 24/7'}
                        </span>
                        {paymentSession?.qrCardUrl ? (
                          <a
                            href={paymentSession.qrCardUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-blue-600 hover:text-blue-700"
                          >
                            <Download className="w-3 h-3" />
                            Tải QR
                          </a>
                        ) : (
                          <span className="text-slate-400">24/7</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bank Account Details */}
                  <div className="flex-1 min-w-0 w-full space-y-2 text-xs">
                    {isCreatingPayment || !paymentSession ? (
                      <div className="space-y-2.5 animate-pulse py-1">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Ngân hàng thụ hưởng:</span>
                          <div className="h-4 w-36 bg-slate-200 rounded mt-1" />
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Số tài khoản:</span>
                          <div className="h-9 w-full bg-slate-200/80 rounded-xl mt-1" />
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Chủ tài khoản:</span>
                          <div className="h-4 w-48 bg-slate-200 rounded mt-1" />
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Nội dung chuyển khoản (bắt buộc đúng 100%):</span>
                          <div className="h-9 w-full bg-rose-100/70 rounded-xl mt-1" />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Ngân hàng thụ hưởng:</span>
                          <span className="font-bold text-slate-800">{paymentSession.bankName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Số tài khoản:</span>
                          <div className="flex items-center justify-between font-mono font-bold text-blue-700 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs mt-0.5">
                            <span className="text-sm tracking-wider">{paymentSession.bankAccount}</span>
                            <button
                              onClick={() => handleCopy(paymentSession.bankAccount, 'stk')}
                              className="text-[10px] text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer font-sans"
                            >
                              {copiedField === 'stk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              {copiedField === 'stk' ? 'Đã chép' : 'Sao chép'}
                            </button>
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Chủ tài khoản:</span>
                          <span className="font-bold text-slate-800 block break-words">{paymentSession.accountName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Nội dung chuyển khoản (bắt buộc đúng 100%):</span>
                          <div className="flex items-center justify-between font-mono text-xs font-bold text-rose-700 bg-rose-50/70 px-2.5 py-1.5 rounded-xl border border-rose-200 mt-0.5">
                            <span className="truncate">{paymentSession.transferContent}</span>
                            <button
                              onClick={() => handleCopy(paymentSession.transferContent, 'content')}
                              className="text-[10px] text-rose-600 hover:text-rose-800 flex items-center gap-1 shrink-0 ml-2 cursor-pointer font-sans"
                            >
                              {copiedField === 'content' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              {copiedField === 'content' ? 'Đã chép' : 'Sao chép'}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                /* View 2: Full Napas VietQR Card */
                <div className="flex flex-col items-center">
                  <div className="max-w-[280px] sm:max-w-[320px] w-full bg-white p-2 rounded-2xl border border-slate-200 shadow-md">
                    {paymentSession?.qrCardUrl ? (
                      <img
                        src={paymentSession.qrCardUrl}
                        alt="Thẻ VietQR Napas 247 đầy đủ"
                        className="w-full h-auto rounded-xl object-contain"
                      />
                    ) : (
                      <div className="p-8 text-center text-slate-400 text-xs">Đang tải thẻ VietQR...</div>
                    )}
                  </div>
                  <div className="mt-2 text-center text-[11px] text-slate-500">
                    Nội dung chuyển khoản: <span className="font-mono font-bold text-rose-600">{paymentSession?.transferContent}</span>
                  </div>
                </div>
              )}

              {/* Real-time Webhook Auto-Reconciliation Status Banner */}
              <div className="mt-3.5 pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                  </span>
                  <span>Lắng nghe biến động số dư Napas 24/7 (Tự động gạch nợ sau 1-5s)</span>
                </div>
                <span className="text-[10px] text-slate-400">Không cần bấm hoàn tất</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedFeeForPayment(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isConfirmingPayment || isCreatingPayment || !paymentSession}
                onClick={() => handleConfirmPayment(selectedFeeForPayment.id)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isConfirmingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang kiểm tra giao dịch...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{paymentSession?.provider === 'payos' ? 'Kiểm tra giao dịch ngay' : 'Tôi đã chuyển khoản xong'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: XEM BIÊN LAI ĐIỆN TỬ (ĐÃ THANH TOÁN) */}
      {/* ========================================================================= */}
      {selectedFeeForReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setSelectedFeeForReceipt(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Receipt Header */}
            <div className="text-center border-b border-slate-100 pb-4 mb-4">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI</div>
              <div className="text-sm font-black text-slate-900 uppercase">TRƯỜNG THPT CHUYÊN “HỌC LẠI”</div>
              <div className="text-xs text-slate-500 mt-0.5">Mã định danh: 010048293 • Cổng SOMS Pay</div>
              <div className="inline-block mt-3 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-black text-xs border border-emerald-200">
                BIÊN LAI THU TIỀN ĐIỆN TỬ
              </div>
            </div>

            {/* Receipt Info */}
            <div className="space-y-2.5 text-xs text-slate-700 mb-5">
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Số biên nhận:</span>
                <span className="font-mono font-bold text-slate-900">{selectedFeeForReceipt.receiptCode || 'BL-2025-10-8542'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Họ và tên học sinh:</span>
                <span className="font-bold text-slate-900">Nguyễn Minh Anh</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Mã số học sinh / Lớp:</span>
                <span className="font-mono font-bold text-slate-900">HS230145 – Lớp 11A1</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Khoản thu:</span>
                <span className="font-bold text-slate-900">{selectedFeeForReceipt.title}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Thời gian thu tiền:</span>
                <span className="font-medium text-slate-800">{selectedFeeForReceipt.paidAt || '14/10/2025 – 09:30'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Hình thức thanh toán:</span>
                <span className="font-medium text-slate-800">Chuyển khoản QR Napas 24/7 (Vietcombank)</span>
              </div>
              <div className="flex items-center justify-between py-2 pt-3 bg-slate-50 px-3 rounded-xl">
                <span className="font-bold text-slate-900 text-sm">Tổng tiền đã nộp:</span>
                <span className="font-black text-emerald-600 text-lg">{selectedFeeForReceipt.amountFormatted}</span>
              </div>
            </div>

            {/* Stamp Stamp */}
            <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl flex items-center justify-between text-xs text-emerald-800 mb-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <div className="font-bold">ĐÃ XÁC THỰC KÝ ĐIỆN TỬ</div>
                  <div className="text-[10px] text-emerald-600">Phòng Kế toán – Trường THPT Chuyên “Học Lại”</div>
                </div>
              </div>
              <div className="text-right text-[10px] text-slate-400">
                Giá trị pháp lý theo Nghị định 123/2020/NĐ-CP
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedFeeForReceipt(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => handlePrintReceipt(selectedFeeForReceipt.receiptCode)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Mở bản in chuẩn TT78 (PDF)</span>
                <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: XEM CHI TIẾT THÔNG BÁO LIÊN QUAN */}
      {/* ========================================================================= */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setSelectedNotice(null)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 text-xs text-blue-600 font-bold mb-2">
              <Bell className="w-4 h-4" />
              <span>Thông báo từ Phòng Kế toán</span>
            </div>

            <h3 className="text-base font-black text-slate-900 mb-1 leading-snug">
              {selectedNotice.title}
            </h3>
            <div className="text-[11px] text-slate-400 mb-4">Ngày ban hành: {selectedNotice.date}</div>

            <div className="p-4 rounded-2xl bg-slate-50 text-xs text-slate-700 leading-relaxed mb-5 border border-slate-100 font-medium">
              {selectedNotice.content}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: HƯỚNG DẪN THANH TOÁN */}
      {/* ========================================================================= */}
      {showPaymentGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setShowPaymentGuideModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Hướng dẫn thanh toán khoản thu</h3>
                <p className="text-xs text-slate-500">Các phương thức thanh toán không dùng tiền mặt</p>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-slate-900 mb-1 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">1</span>
                  <span>Chuyển khoản VietQR / Mobile Banking (Khuyên dùng)</span>
                </div>
                <p className="text-slate-600 pl-7 leading-relaxed">
                  Mở ứng dụng ngân hàng bất kỳ, quét mã VietQR trên cổng SOMS. Hệ thống tự động điền STK, số tiền và cú pháp mã học sinh. Gạch nợ tự động trong 5 phút.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-slate-900 mb-1 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">2</span>
                  <span>Ví điện tử &amp; Cổng SOMS Pay</span>
                </div>
                <p className="text-slate-600 pl-7 leading-relaxed">
                  Hỗ trợ liên kết tài khoản MoMo, ZaloPay, Viettel Money hoặc thẻ ATM nội địa Napas của phụ huynh.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="font-bold text-slate-900 mb-1 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">3</span>
                  <span>Nộp trực tiếp tại phòng Kế toán</span>
                </div>
                <p className="text-slate-600 pl-7 leading-relaxed">
                  Dành cho trường hợp phụ huynh cần thanh toán bằng tiền mặt hoặc quẹt thẻ POS trực tiếp tại Phòng Kế toán (Tầng 1 Nhà Hiệu bộ).
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowPaymentGuideModal(false)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Đã rõ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: XEM MẪU BIÊN NHẬN */}
      {/* ========================================================================= */}
      {showReceiptTemplateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setShowReceiptTemplateModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Mẫu biên nhận thu tiền điện tử</h3>
                <p className="text-xs text-slate-500">Mẫu chuẩn theo Thông tư 78 của Bộ Tài chính</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 text-xs space-y-2 mb-5">
              <div className="text-center font-bold text-slate-800 pb-2 border-b border-slate-200">
                PHIẾU THU TIỀN ĐIỆN TỬ (MẪU MINH HỌA)
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Đơn vị phát hành:</span>
                <span className="font-bold text-slate-900">THPT Chuyên “Học Lại”</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Ký hiệu mẫu:</span>
                <span className="font-mono font-bold text-slate-900">01GTTT0/001</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Xác thực:</span>
                <span className="font-bold text-emerald-600">Chữ ký số tập trung CKS VNPT</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-200">
                Sau khi thanh toán thành công qua ngân hàng hoặc cổng SOMS Pay, hệ thống tự động sinh biên lai có mã tra cứu và gửi về email học sinh / phụ huynh trong 24 giờ.
              </p>
            </div>

            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => handlePrintReceipt('BL-2025-10-8542')}
                className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Xem bản in mẫu chuẩn TT78 (PDF)</span>
                <ExternalLink className="w-3 h-3 ml-0.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowReceiptTemplateModal(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: LIÊN HỆ PHÒNG KẾ TOÁN */}
      {/* ========================================================================= */}
      {showContactAccountantModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setShowContactAccountantModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Liên hệ phòng Kế toán</h3>
                <p className="text-xs text-slate-500">Trường THPT Chuyên “Học Lại”</p>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Đường dây nóng tài vụ:</div>
                  <div className="font-bold text-slate-800">024 3858 2931 (Máy lẻ 104)</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Hòm thư điện tử:</div>
                  <div className="font-bold text-slate-800">ketoan@nguyentrai.edu.vn</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <Building className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Địa điểm làm việc:</div>
                  <div className="font-bold text-slate-800">Phòng 102 – Tầng 1 Nhà Hiệu bộ (Dãy A)</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400">Thời gian tiếp nhận phụ huynh &amp; học sinh:</div>
                  <div className="font-bold text-slate-800">Sáng 07:30 – 11:30 • Chiều 13:30 – 17:00 (Thứ 2 – Thứ 6)</div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowContactAccountantModal(false)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: HỒ SƠ MIỄN GIẢM HỌC PHÍ CHÍNH SÁCH (NGHỊ ĐỊNH 81/2021/NĐ-CP) */}
      {/* ========================================================================= */}
      {showExemptionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => { setShowExemptionModal(false); setShowNewExemptionForm(false); }}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Hồ sơ miễn giảm chính sách (Nghị định 81/2021/NĐ-CP)
                </h3>
                <p className="text-xs text-slate-500">
                  Cơ chế giải quyết miễn, giảm học phí và các khoản thu học đường theo quy định Chính phủ
                </p>
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4 text-xs">
              {/* Banner NĐ 81 */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 text-amber-900 space-y-1.5">
                <div className="font-bold text-xs flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span>Quy định các mức đối tượng theo Nghị định 81:</span>
                </div>
                <div className="text-[11px] text-amber-800 space-y-1 pl-6">
                  <div>&bull; <strong>Miễn 100%:</strong> Con liệt sĩ, con thương binh nặng, người khuyết tật, mồ côi cả cha lẫn mẹ.</div>
                  <div>&bull; <strong>Giảm 70%:</strong> Học sinh là người dân tộc thiểu số tại thôn/bản đặc biệt khó khăn.</div>
                  <div>&bull; <strong>Giảm 50%:</strong> Học sinh thuộc hộ cận nghèo theo chuẩn nghèo đa chiều quốc gia.</div>
                </div>
              </div>

              {/* Action: Toggle New Form */}
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Danh sách hồ sơ đã gửi ({exemptionRequests.length})
                </span>
                {!showNewExemptionForm && (
                  <button
                    type="button"
                    onClick={() => setShowNewExemptionForm(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    <span>Nộp đơn đề nghị mới</span>
                  </button>
                )}
              </div>

              {/* New Exemption Form */}
              {showNewExemptionForm && (
                <form onSubmit={handleSubmitExemption} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in duration-150">
                  <div className="font-bold text-slate-900 flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="flex items-center gap-1.5 text-blue-700">
                      <FileText className="w-4 h-4" />
                      <span>Đơn đề nghị miễn giảm học phí mới</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNewExemptionForm(false)}
                      className="text-[11px] text-slate-400 hover:text-slate-600"
                    >
                      Hủy bỏ
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Đối tượng chính sách (NĐ 81) *
                      </label>
                      <select
                        value={exemptionFormData.policyType}
                        onChange={(e) => {
                          const val = e.target.value;
                          const name = val === 'mien_100'
                            ? 'Miễn 100% học phí (Con liệt sĩ, con thương binh nặng, khuyết tật)'
                            : val === 'giam_70'
                            ? 'Giảm 70% học phí (Dân tộc thiểu số vùng đặc biệt khó khăn)'
                            : 'Giảm 50% học phí (Học sinh thuộc hộ cận nghèo)';
                          const pct = val === 'mien_100' ? 100 : val === 'giam_70' ? 70 : 50;
                          setExemptionFormData(prev => ({
                            ...prev,
                            policyType: val,
                            policyTypeName: name,
                            discountPercentage: pct
                          }));
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="mien_100">Miễn 100% học phí (Con liệt sĩ, thương binh nặng, khuyết tật)</option>
                        <option value="giam_70">Giảm 70% học phí (Dân tộc thiểu số vùng ĐBKK)</option>
                        <option value="giam_50">Giảm 50% học phí (Hộ cận nghèo)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Áp dụng cho kỳ học
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          value={`${exemptionFormData.academicYear} – ${exemptionFormData.semester}`}
                          className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Căn cứ pháp lý &amp; Lý do hoàn cảnh cụ thể *
                    </label>
                    <textarea
                      rows={2}
                      value={exemptionFormData.reason}
                      onChange={(e) => setExemptionFormData(prev => ({ ...prev, reason: e.target.value }))}
                      placeholder="Ghi rõ thông tin thẻ thương binh/chứng nhận hộ nghèo/quyết định trợ cấp..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Giấy tờ / Tệp minh chứng đính kèm
                    </label>
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-dashed border-slate-300 hover:border-blue-400 cursor-pointer transition-colors">
                        <div className="flex items-center gap-2 min-w-0">
                          {isUploadingExemptionFile ? (
                            <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                          ) : (
                            <FilePlus className="w-4 h-4 text-blue-600 shrink-0" />
                          )}
                          <span className="text-xs text-slate-700 font-medium truncate">
                            {isUploadingExemptionFile
                              ? 'Đang tải tệp lên...'
                              : exemptionFormData.attachmentFileName
                              ? exemptionFormData.attachmentFileName
                              : 'Chọn tệp minh chứng (PDF, PNG, JPG - tối đa 5MB)'}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px] shrink-0">
                          Chọn tệp
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={handleExemptionFileChange}
                          className="hidden"
                        />
                      </label>
                      {exemptionUploadError && (
                        <span className="text-[11px] text-rose-600 font-medium">{exemptionUploadError}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowNewExemptionForm(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingExemption}
                      className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSubmittingExemption ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>Gửi hồ sơ xét duyệt</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Requests List */}
              {isLoadingExemptions ? (
                <div className="p-8 text-center text-slate-400 flex flex-col items-center gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  <span>Đang tải danh sách hồ sơ miễn giảm...</span>
                </div>
              ) : exemptionRequests.length === 0 ? (
                <div className="p-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                  Bạn chưa có hồ sơ miễn giảm nào được gửi. Nhấn "Nộp đơn đề nghị mới" để tạo hồ sơ theo NĐ 81.
                </div>
              ) : (
                <div className="space-y-3">
                  {exemptionRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:border-slate-300 transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                            <span>{req.policyTypeName}</span>
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
                              {req.discountPercentage}%
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {req.academicYear} &bull; {req.semester} &bull; Nộp ngày: {req.createdAtFormatted || '05/09/2025'}
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div>
                          {req.status === 'approved' ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{req.statusTextVi}</span>
                            </span>
                          ) : req.status === 'rejected' ? (
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                              Từ chối
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>{req.statusTextVi}</span>
                              </span>
                              {/* Quick Test Approve button for testing / verification */}
                              <button
                                type="button"
                                title="Bấm để mô phỏng Kế toán duyệt ngay lập tức và cấn trừ học phí"
                                onClick={() => handleSimulateApproveExemption(req.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-2xs transition-colors cursor-pointer"
                              >
                                Duyệt thử nghiệm
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Reason & Evidence */}
                      <div className="text-[11.5px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1">
                        <div><strong>Căn cứ:</strong> {req.reason}</div>
                        {req.attachmentFileName && (
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-0.5">
                            <FileText className="w-3.5 h-3.5 text-blue-500" />
                            <span>
                              Giấy tờ đính kèm:{' '}
                              {req.attachmentUrl && req.attachmentUrl.startsWith('/uploads/') ? (
                                <a
                                  href={req.attachmentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                                >
                                  <span>{req.attachmentFileName}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <strong>{req.attachmentFileName}</strong>
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Review details if approved */}
                      {req.reviewedBy && (
                        <div className="text-[11px] text-emerald-700 bg-emerald-50/60 p-2 rounded-xl flex items-center justify-between">
                          <span>
                            Duyệt bởi: <strong>{req.reviewedBy}</strong> ({req.reviewedAtFormatted || '10/09/2025'})
                          </span>
                          <span className="font-bold">
                            Đã giảm trừ: {req.approvedDiscountAmountFormatted || '1.500.000đ'}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end pt-3 mt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setShowExemptionModal(false); setShowNewExemptionForm(false); }}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 8: VIDEO HƯỚNG DẪN THANH TOÁN TRỰC TUYẾN                           */}
      {/* ========================================================================= */}
      {showVideoGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setShowVideoGuideModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <PlayCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Video hướng dẫn nộp học phí qua VietQR Napas 24/7
                </h3>
                <p className="text-xs text-slate-500">
                  Dành cho Phụ huynh &amp; Học sinh Trường THPT Chuyên “Học Lại”
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-900 aspect-video border border-slate-200 flex flex-col items-center justify-center text-white p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-blue-600/20 border border-blue-400/40 flex items-center justify-center">
                <PlayCircle className="w-8 h-8 text-blue-400" />
              </div>
              <div className="max-w-md space-y-1.5">
                <div className="text-sm font-bold">
                  Quy trình 3 bước quét mã VietQR tự động gạch nợ (1:45)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  1. Chọn khoản thu &rarr; 2. Quét mã QR bằng App Ngân hàng (kiểm tra tên chủ TK: TRUONG THPT CHUYEN HOC LAI) &rarr; 3. Hệ thống tự động gạch nợ &amp; xuất biên lai điện tử.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowVideoGuideModal(false);
                    setShowPaymentGuideModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  Xem hướng dẫn chi tiết từng bước
                </button>
                <a
                  href="https://zalo.me/02438551234"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Cần hỗ trợ qua Zalo</span>
                </a>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500">
              <span>Lưu ý: Tuyệt đối không chuyển khoản vào tài khoản cá nhân.</span>
              <button
                type="button"
                onClick={() => setShowVideoGuideModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
