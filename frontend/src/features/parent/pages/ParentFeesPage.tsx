import React, { useState, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { 
  ChildFeeSummary, 
  ChildFeeItem, 
  FeeReceiptItem,
  ParentCreatePaymentResponse,
  ParentPaymentStatusResponse,
  ParentFeeExemptionRequest,
  FamilyFeeOverview,
  ParentPaymentTransaction,
  ParentFeeNotification
} from '../types/parent.types';
import { 
  Wallet, 
  Download, 
  Receipt, 
  Clock, 
  Check, 
  X, 
  ChevronRight, 
  ChevronDown,
  Layers, 
  CheckCircle2, 
  Calendar as CalendarIcon, 
  QrCode, 
  Headphones, 
  Edit3, 
  Phone, 
  CreditCard, 
  Copy, 
  Coins, 
  Printer, 
  Send,
  Building,
  User,
  GraduationCap,
  Search,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  Upload,
  FileText,
  ExternalLink,
  Bell,
  Users
} from 'lucide-react';

export const ParentFeesPage: React.FC = () => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();
  const [feeSummary, setFeeSummary] = useState<ChildFeeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filter dropdowns
  const [selectedYear, setSelectedYear] = useState('2025 – 2026');
  const [selectedSemester, setSelectedSemester] = useState('Học kỳ I');

  // Navigation tab
  const [activeTab, setActiveTab] = useState<'fees_list' | 'history' | 'receipts' | 'policy'>('fees_list');

  // Modals
  const [payingFeeItem, setPayingFeeItem] = useState<ChildFeeItem | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<FeeReceiptItem | null>(null);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isAllHistoryModalOpen, setIsAllHistoryModalOpen] = useState(false);
  const [isAllReceiptsModalOpen, setIsAllReceiptsModalOpen] = useState(false);

  // Support inquiry form state
  const [supportSubject, setSupportSubject] = useState('');
  const [supportContent, setSupportContent] = useState('');
  const [isSubmittingSupport, setIsSubmittingSupport] = useState(false);
  const [supportSuccess, setSupportSuccess] = useState(false);

  // Copy notification & dynamic VietQR payment session
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [paymentSuccessNotice, setPaymentSuccessNotice] = useState(false);
  const [selectedFeeIds, setSelectedFeeIds] = useState<string[]>([]);
  const [paymentSession, setPaymentSession] = useState<ParentCreatePaymentResponse | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<ParentPaymentStatusResponse | null>(null);
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  // Phase 1: Fee filter & search
  const [feeFilter, setFeeFilter] = useState<'all' | 'unpaid' | 'paid' | 'overdue'>('all');
  const [feeSearch, setFeeSearch] = useState('');

  // Phase 3: Exemption / Extension request state (Database + Accountant Sync)
  const [exemptionType, setExemptionType] = useState<'exemption' | 'extension'>('exemption');
  const [exemptionPolicy, setExemptionPolicy] = useState('ho_can_ngheo');
  const [exemptionReason, setExemptionReason] = useState('');
  const [exemptionList, setExemptionList] = useState<ParentFeeExemptionRequest[]>([]);
  const [exemptionAttachment, setExemptionAttachment] = useState<{ attachmentUrl: string; attachmentFileName: string } | null>(null);
  const [isUploadingExemptionFile, setIsUploadingExemptionFile] = useState(false);
  const [exemptionUploadError, setExemptionUploadError] = useState<string | null>(null);
  const [isSubmittingExemption, setIsSubmittingExemption] = useState(false);
  const [exemptionSubmitError, setExemptionSubmitError] = useState<string | null>(null);
  const [exemptionSuccess, setExemptionSuccess] = useState(false);

  // Phase 4: Family overview, full transaction history & auto notifications
  const [familyOverview, setFamilyOverview] = useState<FamilyFeeOverview | null>(null);
  const [transactions, setTransactions] = useState<ParentPaymentTransaction[]>([]);
  const [feeNotifications, setFeeNotifications] = useState<ParentFeeNotification[]>([]);

  const reloadFees = async () => {
    if (!selectedChild) return;
    try {
      const [data, exemptions, fam, txns, notifs] = await Promise.all([
        parentApi.getChildFees(selectedChild.studentId, selectedYear, selectedSemester),
        parentApi.getChildFeeExemptions(selectedChild.studentId),
        parentApi.getFamilyFeeOverview(selectedYear, selectedSemester),
        parentApi.getChildPaymentTransactions(selectedChild.studentId),
        parentApi.getChildFeeNotifications(selectedChild.studentId)
      ]);
      setFeeSummary(data);
      setExemptionList(exemptions);
      setFamilyOverview(fam);
      setTransactions(txns);
      setFeeNotifications(notifs);
    } catch (err) {
      console.error('Error refreshing fee summary:', err);
    }
  };

  useEffect(() => {
    if (!selectedChild) return;

    let isMounted = true;
    const loadFees = async () => {
      setIsLoading(true);
      setSelectedFeeIds([]);
      try {
        const [data, exemptions, fam, txns, notifs] = await Promise.all([
          parentApi.getChildFees(selectedChild.studentId, selectedYear, selectedSemester),
          parentApi.getChildFeeExemptions(selectedChild.studentId),
          parentApi.getFamilyFeeOverview(selectedYear, selectedSemester),
          parentApi.getChildPaymentTransactions(selectedChild.studentId),
          parentApi.getChildFeeNotifications(selectedChild.studentId)
        ]);
        if (isMounted) {
          setFeeSummary(data);
          setExemptionList(exemptions);
          setFamilyOverview(fam);
          setTransactions(txns);
          setFeeNotifications(notifs);
        }
      } catch (err) {
        console.error('Error fetching fee summary:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadFees();
    return () => {
      isMounted = false;
    };
  }, [selectedChild, selectedYear, selectedSemester]);

  // Countdown & real-time polling for active VietQR session
  useEffect(() => {
    if (!isQrModalOpen || !paymentSession || !selectedChild) return;
    if (paymentStatus?.status === 'completed' || paymentStatus?.status === 'expired') return;

    const updateCountdown = () => {
      const expiresMs = new Date(paymentSession.expiresAt).getTime();
      const diffSec = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
      setRemainingSeconds(diffSec);
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);

    const poller = setInterval(async () => {
      try {
        const st = await parentApi.getChildPaymentStatus(selectedChild.studentId, paymentSession.transactionId);
        setPaymentStatus(st);
        if (st.status === 'completed') {
          setPaymentSuccessNotice(true);
          setSelectedFeeIds([]);
          await reloadFees();
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(poller);
    };
  }, [isQrModalOpen, paymentSession, paymentStatus?.status, selectedChild?.studentId]);

  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN').format(num) + ' đ';
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const startPaymentSession = async (feeIds: string[], displayItem: ChildFeeItem) => {
    if (!selectedChild) return;
    setPayingFeeItem(displayItem);
    setIsQrModalOpen(true);
    setIsCreatingPayment(true);
    setPaymentError(null);
    setPaymentSession(null);
    setPaymentStatus(null);
    setPaymentSuccessNotice(false);

    try {
      const session = await parentApi.createChildPayment(selectedChild.studentId, feeIds, 'vietqr');
      setPaymentSession(session);
      const expiresMs = new Date(session.expiresAt).getTime();
      setRemainingSeconds(Math.max(0, Math.floor((expiresMs - Date.now()) / 1000)));
    } catch (err: any) {
      setPaymentError(err?.message || 'Không thể tạo mã VietQR. Vui lòng thử lại.');
    } finally {
      setIsCreatingPayment(false);
    }
  };

  const handleOpenPayment = (item: ChildFeeItem) => {
    void startPaymentSession([item.id], item);
  };

  const handleBatchPayAll = () => {
    if (!feeSummary || feeSummary.outstandingBalance <= 0) return;
    void startPaymentSession([], {
      id: 'batch-all',
      feeName: `Thanh toán gộp toàn bộ công nợ (${selectedSemester})`,
      category: 'Gộp khoản thu',
      amount: feeSummary.outstandingBalance,
      paidAmount: 0,
      dueDate: feeSummary.nearestDueDate || '20/11/2026',
      status: 'unpaid',
      statusTextVi: 'Chờ thanh toán'
    });
  };

  const handleBatchPaySelected = () => {
    if (!feeSummary || selectedFeeIds.length === 0) return;
    const chosen = feeSummary.feeItems.filter(i => selectedFeeIds.includes(i.id) && i.status !== 'paid');
    const total = chosen.reduce((acc, i) => acc + Math.max(0, i.amount - i.paidAmount), 0);
    if (total <= 0) return;
    void startPaymentSession(selectedFeeIds, {
      id: 'batch-selected',
      feeName: `Thanh toán ${chosen.length} khoản thu đã chọn`,
      category: 'Thanh toán gộp',
      amount: total,
      paidAmount: 0,
      dueDate: feeSummary.nearestDueDate || '20/11/2026',
      status: 'unpaid',
      statusTextVi: 'Chờ thanh toán'
    });
  };

  const toggleFeeSelection = (feeId: string) => {
    setSelectedFeeIds(prev =>
      prev.includes(feeId) ? prev.filter(id => id !== feeId) : [...prev, feeId]
    );
  };

  const handleUploadExemptionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChild) return;
    setExemptionUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setExemptionUploadError('Kích thước tệp vượt quá 5MB.');
      return;
    }
    setIsUploadingExemptionFile(true);
    try {
      const uploaded = await parentApi.uploadChildFeeExemptionAttachment(selectedChild.studentId, file);
      setExemptionAttachment({
        attachmentUrl: uploaded.attachmentUrl,
        attachmentFileName: uploaded.attachmentFileName
      });
    } catch (err: any) {
      setExemptionUploadError(err?.message || 'Không thể tải tệp minh chứng lên máy chủ.');
    } finally {
      setIsUploadingExemptionFile(false);
      e.target.value = '';
    }
  };

  const handleSubmitExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !exemptionReason.trim()) return;

    const policyMap: Record<string, { policyType: string; policyTypeName: string; discountPercentage: number }> = {
      ho_ngheo: { policyType: 'mien_100', policyTypeName: 'Hộ nghèo (Miễn 100% học phí)', discountPercentage: 100 },
      ho_can_ngheo: { policyType: 'giam_50', policyTypeName: 'Hộ cận nghèo (Giảm 50% học phí)', discountPercentage: 50 },
      con_thuong_binh: { policyType: 'mien_100', policyTypeName: 'Con thương binh, liệt sĩ (Miễn 100%)', discountPercentage: 100 },
      kho_khan_dot_xuat: { policyType: 'giam_30', policyTypeName: 'Hoàn cảnh khó khăn đột xuất (Giảm 30%)', discountPercentage: 30 }
    };

    const selectedPolicyMeta =
      exemptionType === 'extension'
        ? { policyType: 'gia_han', policyTypeName: 'Xin gia hạn đóng học phí (thêm 15 ngày)', discountPercentage: 0 }
        : (policyMap[exemptionPolicy] || policyMap.ho_can_ngheo);

    setIsSubmittingExemption(true);
    setExemptionSubmitError(null);
    try {
      await parentApi.createChildFeeExemption(selectedChild.studentId, {
        academicYear: selectedYear,
        semester: selectedSemester,
        categoryCode: 'HOC_PHI',
        policyType: selectedPolicyMeta.policyType,
        policyTypeName: selectedPolicyMeta.policyTypeName,
        discountPercentage: selectedPolicyMeta.discountPercentage,
        reason: exemptionReason.trim(),
        attachmentFileName: exemptionAttachment?.attachmentFileName,
        attachmentUrl: exemptionAttachment?.attachmentUrl
      });
      setExemptionReason('');
      setExemptionAttachment(null);
      setExemptionSuccess(true);
      await reloadFees();
      setTimeout(() => setExemptionSuccess(false), 3000);
    } catch (err: any) {
      setExemptionSubmitError(err?.message || 'Không thể gửi hồ sơ tới Phòng Kế toán.');
    } finally {
      setIsSubmittingExemption(false);
    }
  };

  const filteredFeeItems = (feeSummary?.feeItems || []).filter((item) => {
    if (feeFilter === 'paid' && item.status !== 'paid') return false;
    if (feeFilter === 'unpaid' && (item.status === 'paid')) return false;
    if (feeFilter === 'overdue' && item.status !== 'overdue') return false;
    if (feeSearch.trim()) {
      return item.feeName.toLowerCase().includes(feeSearch.trim().toLowerCase());
    }
    return true;
  });

  const unpaidFilteredIds = filteredFeeItems.filter(i => i.status !== 'paid').map(i => i.id);
  const allUnpaidSelected = unpaidFilteredIds.length > 0 && unpaidFilteredIds.every(id => selectedFeeIds.includes(id));

  const toggleSelectAllUnpaid = () => {
    if (allUnpaidSelected) {
      setSelectedFeeIds(prev => prev.filter(id => !unpaidFilteredIds.includes(id)));
    } else {
      setSelectedFeeIds(prev => Array.from(new Set([...prev, ...unpaidFilteredIds])));
    }
  };

  const overdueCount = (feeSummary?.feeItems || []).filter((i) => i.status === 'overdue').length;

  const handleConfirmPaid = async () => {
    if (!selectedChild || !paymentSession) return;
    setIsConfirmingPayment(true);
    setPaymentError(null);
    try {
      if (paymentSession.provider === 'payos') {
        const st = await parentApi.getChildPaymentStatus(selectedChild.studentId, paymentSession.transactionId);
        setPaymentStatus(st);
        if (st.status === 'completed') {
          setPaymentSuccessNotice(true);
          setSelectedFeeIds([]);
          await reloadFees();
        } else {
          setPaymentError('Chưa ghi nhận tiền vào từ PayOS/Ngân hàng. Vui lòng quét mã QR chuyển đúng số tiền & nội dung rồi thử lại sau 3–5 giây.');
        }
        return;
      }

      await parentApi.simulateConfirmChildPayment(selectedChild.studentId, paymentSession.transactionId);
      const st = await parentApi.getChildPaymentStatus(selectedChild.studentId, paymentSession.transactionId);
      setPaymentStatus(st);
      setPaymentSuccessNotice(true);
      setSelectedFeeIds([]);
      await reloadFees();
    } catch (err: any) {
      setPaymentError(err?.message || 'Không thể đối soát giao dịch. Vui lòng thử lại.');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  const handleOpenReceiptByNumber = (receiptNumber?: string, feeName?: string, amount?: number) => {
    const found = feeSummary?.receipts?.find(r => r.receiptNumber === receiptNumber);
    if (found) {
      setActiveReceipt(found);
    } else {
      setActiveReceipt({
        id: 'rc-temp',
        receiptNumber: receiptNumber || 'BL-2026-0915',
        title: `Biên lai thu ${feeName || 'Học phí'}`,
        paidDate: '15/09/2026',
        amount: amount || 1200000,
        payerName: 'Phụ huynh học sinh',
        studentName: selectedChild?.fullName || 'Học sinh',
        className: selectedChild?.className || 'Chưa phân lớp'
      });
    }
  };

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject || !supportContent) return;
    setIsSubmittingSupport(true);
    try {
      await parentApi.createSupportRequest({
        requestType: 'fee',
        subject: supportSubject.trim(),
        description: `[Học sinh: ${selectedChild?.fullName || ''} - ${selectedChild?.className || ''}] ${supportContent.trim()}`
      });
      setSupportSuccess(true);
      setTimeout(() => {
        setIsSupportModalOpen(false);
        setSupportSuccess(false);
        setSupportSubject('');
        setSupportContent('');
      }, 1500);
    } catch (err) {
      console.error('Error submitting fee support request:', err);
    } finally {
      setIsSubmittingSupport(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. TOP BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-50/90 via-sky-50/70 to-indigo-50/40 border border-blue-100 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Wallet className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Khoản thu
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Theo dõi các khoản thu, tình trạng thanh toán và biên lai của con em.
              </p>
            </div>
          </div>

          {/* Right decorative visual illustration: Coins & Invoice */}
          <div className="hidden lg:flex items-center gap-3 pr-2">
            <div className="relative flex items-center">
              <div className="w-22 h-14 bg-white/90 rounded-xl border border-blue-200/70 p-2 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <span className="w-8 h-1.5 bg-blue-500 rounded-full" />
                  <span className="w-4 h-1.5 bg-emerald-400 rounded-full" />
                </div>
                <div className="flex items-center justify-between text-[9px] font-bold text-emerald-600">
                  <span>✔ Đã thu</span>
                  <span>2.9M</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-amber-400 border-2 border-white shadow-md -ml-3 flex items-center justify-center text-white">
                <Coins className="w-5 h-5 text-amber-900" />
              </div>
            </div>
          </div>
        </div>

        {/* Ambient background blur */}
        <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-blue-200/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* 2. FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Child selector */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-600">Chọn con em:</span>
          <div className="relative inline-flex items-center">
            {selectedChild?.avatarUrl && (
              <img
                src={selectedChild.avatarUrl}
                alt={selectedChild.fullName}
                className="w-6 h-6 rounded-full object-cover border border-blue-200 absolute left-2 z-10 pointer-events-none"
              />
            )}
            <select
              value={selectedChild?.studentId || ''}
              onChange={(e) => {
                const found = childrenList.find(c => c.studentId === e.target.value);
                if (found) setSelectedChild(found);
              }}
              className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-9 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {childrenList.map((child) => (
                <option key={child.studentId} value={child.studentId}>
                  {child.fullName} – Lớp {child.className}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Year and Semester Filters */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Year selector */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Năm học:</span>
            <div className="relative inline-block">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="2025 – 2026">2025 – 2026</option>
                <option value="2024 – 2025">2024 – 2025</option>
                <option value="2023 – 2024">2023 – 2024</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Semester selector */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-slate-600">Học kỳ:</span>
            <div className="relative inline-block">
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="Học kỳ I">Học kỳ I</option>
                <option value="Học kỳ II">Học kỳ II</option>
                <option value="Cả năm">Cả năm</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* 2B. TỔNG HỢP CÔNG NỢ ĐA CON & THÔNG BÁO TÀI CHÍNH TỰ ĐỘNG */}
      {familyOverview && familyOverview.children.length > 1 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900">Tổng hợp công nợ toàn gia đình ({familyOverview.children.length} học sinh)</span>
                <span className="text-slate-500 ml-2">
                  Còn phải nộp: <strong className="text-orange-600">{formatVND(familyOverview.totalOutstanding)}</strong>
                </span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">
              Đã đóng: <strong className="text-emerald-600">{formatVND(familyOverview.totalPaid)}</strong> / {formatVND(familyOverview.totalAssigned)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {familyOverview.children.map((ch) => {
              const isCurrent = ch.studentId === selectedChild?.studentId;
              const targetChild = childrenList.find(c => c.studentId === ch.studentId);
              return (
                <button
                  key={ch.studentId}
                  type="button"
                  onClick={() => {
                    if (targetChild) setSelectedChild(targetChild);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-50 border-blue-500 text-blue-800 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{ch.studentName} ({ch.className})</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    ch.outstandingBalance > 0
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {ch.outstandingBalance > 0 ? `Nợ ${formatVND(ch.outstandingBalance)}` : 'Đã đủ'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {feeNotifications.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200/80 p-3.5 shadow-xs space-y-2 print:hidden">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <Bell className="w-4 h-4 text-amber-600" />
            <span>Nhắc hạn &amp; Cập nhật từ Phòng Kế toán ({feeNotifications.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {feeNotifications.map((n) => {
              const tone =
                n.type === 'overdue' || n.type === 'exemption_rejected'
                  ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                  : n.type === 'exemption_approved'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50/70 border-amber-200 text-amber-800';
              return (
                <div key={n.id} className={`p-2.5 rounded-xl border text-xs ${tone}`}>
                  <div className="font-bold flex items-center justify-between gap-2">
                    <span>{n.title}</span>
                    <span className="text-[10px] opacity-75 shrink-0">{n.createdAtFormatted}</span>
                  </div>
                  <div className="text-[11px] mt-0.5 opacity-90">{n.message}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. TOP 5 METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Tổng số phải nộp */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Tổng số phải nộp</div>
            <div className="text-xl font-black text-blue-600 mt-0.5">
              {formatVND(feeSummary?.totalAssigned ?? 0)}
            </div>
          </div>
        </div>

        {/* Card 2: Đã thanh toán */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Đã thanh toán</div>
            <div className="text-xl font-black text-emerald-600 mt-0.5">
              {formatVND(feeSummary?.totalPaid ?? 0)}
            </div>
          </div>
        </div>

        {/* Card 3: Còn phải nộp */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Còn phải nộp</div>
            <div className="text-xl font-black text-orange-500 mt-0.5">
              {formatVND(feeSummary?.outstandingBalance ?? 0)}
            </div>
          </div>
        </div>

        {/* Card 4: Hạn thanh toán gần nhất */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Hạn thanh toán gần nhất</div>
            <div className="text-xl font-black text-indigo-950 mt-0.5">
              {feeSummary?.nearestDueDate || 'Không có'}
            </div>
          </div>
        </div>

        {/* Card 5: Hướng dẫn thanh toán (with QR code) */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-blue-600">Hướng dẫn thanh toán</div>
            <div className="text-[10px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
              Xem các hình thức thanh toán, tài khoản thu của nhà trường.
            </div>
            <button
              onClick={() => setIsGuideModalOpen(true)}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 mt-1.5 transition-colors cursor-pointer"
            >
              <span>Xem hướng dẫn</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {/* QR Code thumbnail */}
          <div 
            onClick={() => setIsGuideModalOpen(true)}
            className="w-13 h-13 rounded-xl border border-slate-200 p-1 bg-slate-50 hover:bg-blue-50 transition-colors shrink-0 flex items-center justify-center cursor-pointer shadow-2xs"
            title="Bấm để xem mã QR thanh toán"
          >
            <QrCode className="w-full h-full text-slate-900" />
          </div>
        </div>
      </div>

      {/* 4. TABS ROW */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('fees_list')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap ${
            activeTab === 'fees_list'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Danh sách khoản thu</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('history');
            setIsAllHistoryModalOpen(true);
          }}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Lịch sử thanh toán</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('receipts');
            setIsAllReceiptsModalOpen(true);
          }}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap ${
            activeTab === 'receipts'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Biên lai điện tử</span>
        </button>

        <button
          onClick={() => setActiveTab('policy')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap ${
            activeTab === 'policy'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Miễn giảm &amp; Gia hạn</span>
        </button>
      </div>

      {isLoading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <div className="w-8 h-8 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <div className="text-sm font-semibold text-slate-700">Đang tải dữ liệu khoản thu...</div>
        </div>
      ) : activeTab === 'policy' ? (
        /* TAB: MIỄN GIẢM HỌC PHÍ & GIA HẠN NỘP PHÍ */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Gửi đề nghị Miễn giảm học phí / Gia hạn đóng phí</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Hồ sơ sẽ được chuyển tới Phòng Kế toán xem xét và cập nhật trực tiếp vào công nợ của học sinh {selectedChild?.fullName}.
              </p>
            </div>

            {exemptionSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Đã gửi hồ sơ thành công tới Phòng Kế toán!</span>
              </div>
            )}

            {exemptionSubmitError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {exemptionSubmitError}
              </div>
            )}

            <form onSubmit={handleSubmitExemption} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setExemptionType('exemption')}
                  className={`p-3 rounded-xl border text-left font-bold cursor-pointer ${
                    exemptionType === 'exemption'
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Đề nghị miễn giảm học phí
                </button>
                <button
                  type="button"
                  onClick={() => setExemptionType('extension')}
                  className={`p-3 rounded-xl border text-left font-bold cursor-pointer ${
                    exemptionType === 'extension'
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Xin gia hạn đóng học phí
                </button>
              </div>

              {exemptionType === 'exemption' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đối tượng chính sách (Nghị định 81)</label>
                  <select
                    value={exemptionPolicy}
                    onChange={(e) => setExemptionPolicy(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="ho_ngheo">Hộ nghèo (Miễn 100%)</option>
                    <option value="ho_can_ngheo">Hộ cận nghèo (Giảm 50%)</option>
                    <option value="con_thuong_binh">Con thương binh, liệt sĩ (Miễn 100%)</option>
                    <option value="kho_khan_dot_xuat">Hoàn cảnh khó khăn đột xuất (Giảm 30%)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Lý do &amp; Đề xuất chi tiết *</label>
                <textarea
                  rows={3}
                  required
                  value={exemptionReason}
                  onChange={(e) => setExemptionReason(e.target.value)}
                  placeholder="Trình bày hoàn cảnh hoặc đề xuất thời gian gia hạn..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tài liệu minh chứng (PDF, JPG, PNG – tối đa 5MB)</label>
                {exemptionAttachment ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="font-semibold text-blue-800 truncate">{exemptionAttachment.attachmentFileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExemptionAttachment(null)}
                      className="text-slate-500 hover:text-rose-600 p-1 cursor-pointer"
                      title="Xóa tệp đính kèm"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 rounded-xl hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span className="font-semibold text-slate-600">
                      {isUploadingExemptionFile ? 'Đang tải tệp lên...' : 'Chọn tệp minh chứng từ máy'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={isUploadingExemptionFile}
                      onChange={handleUploadExemptionFile}
                      className="hidden"
                    />
                  </label>
                )}
                {exemptionUploadError && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1">{exemptionUploadError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmittingExemption || isUploadingExemptionFile}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmittingExemption ? 'Đang gửi...' : 'Gửi Phòng Kế toán'}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Hồ sơ miễn giảm &amp; gia hạn đã gửi</h3>
            {exemptionList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                Chưa có hồ sơ miễn giảm hay gia hạn nào.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
                {exemptionList.map((ex) => {
                  const statusBadgeClass =
                    ex.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : ex.status === 'rejected'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200';

                  return (
                    <div key={ex.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {ex.policyType === 'gia_han' ? 'Xin gia hạn đóng học phí' : 'Đề nghị miễn giảm học phí'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${statusBadgeClass}`}>
                          {ex.statusTextVi}
                        </span>
                      </div>
                      <div className="text-blue-700 font-semibold">{ex.policyTypeName}</div>
                      <div className="text-slate-600">{ex.reason}</div>
                      {ex.attachmentFileName && ex.attachmentUrl && (
                        <a
                          href={ex.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline font-semibold"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{ex.attachmentFileName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {ex.status === 'approved' && ex.approvedDiscountAmountFormatted && (
                        <div className="text-[11px] font-bold text-emerald-700">
                          Đã cấn trừ công nợ: {ex.approvedDiscountAmountFormatted}
                        </div>
                      )}
                      {ex.reviewNotes && (
                        <div className="p-2 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700">
                          <span className="font-bold">Phản hồi Kế toán:</span> {ex.reviewNotes}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400">
                        Ngày gửi: {ex.createdAtFormatted || ex.createdAt}
                        {ex.reviewedAtFormatted ? ` • Duyệt: ${ex.reviewedAtFormatted}` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MAIN 2-COLUMN VIEW */
        <div className="space-y-4">
          {/* Due date / Overdue alert + Batch Pay All */}
          {feeSummary && feeSummary.outstandingBalance > 0 && (
            <div className="bg-gradient-to-r from-orange-50 via-white to-amber-50 border border-orange-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-start sm:items-center gap-3 text-xs">
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-extrabold text-slate-900 text-sm">
                    Tổng công nợ còn phải nộp: <span className="text-orange-600">{formatVND(feeSummary.outstandingBalance)}</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    {overdueCount > 0
                      ? `Có ${overdueCount} khoản thu đã quá hạn. Vui lòng hoàn tất sớm.`
                      : `Hạn nộp gần nhất: ${feeSummary.nearestDueDate || '20/11/2026'}. Bạn có thể thanh toán gộp 1 lần qua VietQR.`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedChild) {
                      void parentApi.exportChildFeesCsv(selectedChild.studentId, selectedYear, selectedSemester);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất Excel (CSV)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In bảng kê</span>
                </button>
                {selectedFeeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchPaySelected}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Thanh toán đã chọn ({selectedFeeIds.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleBatchPayAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Thanh toán tất cả</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* ================= LEFT COLUMN (8 COLS) ================= */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              {/* Header */}
              <div className="p-4 border-b border-slate-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Coins className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900">
                      Các khoản thu trong {selectedSemester}
                    </h3>
                  </div>

                  <span className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 px-3 py-1 rounded-full">
                    Hạn nộp: {feeSummary?.nearestDueDate || '20/11/2026'}
                  </span>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:hidden">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'unpaid', label: 'Chưa hoàn tất' },
                        { id: 'paid', label: 'Đã nộp' },
                        { id: 'overdue', label: 'Quá hạn' }
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFeeFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          feeFilter === f.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-52">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={feeSearch}
                      onChange={(e) => setFeeSearch(e.target.value)}
                      placeholder="Tìm tên khoản thu..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center print:hidden">
                        <input
                          type="checkbox"
                          checked={allUnpaidSelected}
                          disabled={unpaidFilteredIds.length === 0}
                          onChange={toggleSelectAllUnpaid}
                          title="Chọn tất cả khoản chưa nộp"
                          className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-3 w-12 text-center">STT</th>
                      <th className="py-3 px-3">Khoản thu</th>
                      <th className="py-3 px-3 text-right">Số tiền (đ)</th>
                      <th className="py-3 px-3 text-right">Đã nộp (đ)</th>
                      <th className="py-3 px-3 text-right">Còn lại (đ)</th>
                      <th className="py-3 px-3 text-center">Hạn nộp</th>
                      <th className="py-3 px-3 text-center">Trạng thái</th>
                      <th className="py-3 px-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredFeeItems.map((item, idx) => {
                      const remaining = item.amount - item.paidAmount;
                      const isPaid = item.status === 'paid';
                      const isPartial = item.status === 'partially_paid';
                      const isChecked = selectedFeeIds.includes(item.id);

                      return (
                        <tr key={item.id} className={`hover:bg-slate-50/70 transition-colors ${isChecked ? 'bg-blue-50/40' : ''}`}>
                          <td className="py-3 px-3 text-center print:hidden">
                            {!isPaid ? (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleFeeSelection(item.id)}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                            ) : (
                              <span className="text-slate-300">–</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {item.feeName}
                          </td>
                          <td className="py-3 px-3 text-right font-medium text-slate-700 whitespace-nowrap">
                            {formatVND(item.amount).replace(' đ', '')}
                          </td>
                          <td className="py-3 px-3 text-right font-medium text-slate-700 whitespace-nowrap">
                            {formatVND(item.paidAmount).replace(' đ', '')}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                            {remaining === 0 ? '0' : (
                              <span className="text-orange-500">
                                {formatVND(remaining).replace(' đ', '')}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-600 whitespace-nowrap">
                            {item.dueDate}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            {isPaid && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Check className="w-3 h-3" />
                                <span>Đã thanh toán</span>
                              </span>
                            )}
                            {isPartial && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <span>Chưa hoàn tất</span>
                              </span>
                            )}
                            {!isPaid && !isPartial && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span>Chưa thanh toán</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            {isPaid ? (
                              <button
                                onClick={() => handleOpenReceiptByNumber(item.receiptNumber, item.feeName, item.amount)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[11px] transition-colors cursor-pointer border border-blue-200"
                              >
                                <Receipt className="w-3 h-3" />
                                <span>Xem biên lai</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenPayment(item)}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-[#1877F2] hover:bg-blue-600 text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer shadow-xs"
                              >
                                <CreditCard className="w-3 h-3" />
                                <span>Thanh toán</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {/* Footer Total Row */}
                  <tfoot className="bg-slate-50 font-bold text-xs border-t-2 border-slate-200 text-slate-900">
                    <tr>
                      <td className="print:hidden"></td>
                      <td colSpan={2} className="py-3 px-3 text-left font-black">
                        Tổng cộng
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatVND(feeSummary?.totalAssigned ?? 0).replace(' đ', '')}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatVND(feeSummary?.totalPaid ?? 0).replace(' đ', '')}
                      </td>
                      <td className="py-3 px-3 text-right text-orange-500 font-black">
                        {formatVND(feeSummary?.outstandingBalance ?? 0).replace(' đ', '')}
                      </td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN (4 COLS) ================= */}
          <div className="lg:col-span-4 space-y-4">
            {/* Card 1: Lịch sử thanh toán gần đây */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="font-bold text-xs text-slate-900">
                    Lịch sử thanh toán gần đây
                  </h3>
                </div>

                <button
                  onClick={() => setIsAllHistoryModalOpen(true)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 transition-colors cursor-pointer"
                >
                  <span>Xem tất cả</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 3 rows */}
              <div className="mt-3 space-y-2.5 text-xs">
                {feeSummary?.paymentHistory?.slice(0, 3).map((hist) => (
                  <div key={hist.id} className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-slate-50">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span className="text-slate-500 text-[11px] whitespace-nowrap">{hist.date}</span>
                      <span className="text-slate-900 font-semibold truncate text-[11px]">{hist.title}</span>
                    </div>
                    <span className="font-bold text-emerald-600 whitespace-nowrap text-xs">
                      {formatVND(hist.amount)}
                    </span>
                  </div>
                ))}
              </div>

              {transactions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Giao dịch VietQR / Quầy gần nhất
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {transactions.slice(0, 4).map((txn) => {
                      const badge =
                        txn.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : txn.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200';
                      return (
                        <div key={txn.id} className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-[11px] space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-800">{txn.transactionCode}</span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge}`}>
                              {txn.statusTextVi}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-slate-500">
                            <span>{txn.paymentMethodTextVi} • {txn.createdAtFormatted}</span>
                            <span className="font-bold text-slate-900">{formatVND(txn.amount)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: Biên lai điện tử */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Receipt className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="font-bold text-xs text-slate-900">
                    Biên lai điện tử
                  </h3>
                </div>

                <button
                  onClick={() => setIsAllReceiptsModalOpen(true)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 transition-colors cursor-pointer"
                >
                  <span>Xem tất cả</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Latest E-Receipt Item */}
              {(() => {
                const latestReceipt = feeSummary?.receipts?.[0];
                if (!latestReceipt) {
                  return (
                    <div className="mt-3 p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-500">
                      Chưa có biên lai điện tử nào được phát hành trong kỳ này.
                    </div>
                  );
                }
                return (
                  <div className="mt-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center font-black text-[10px] shrink-0 shadow-2xs">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <div 
                          onClick={() => handleOpenReceiptByNumber(latestReceipt.receiptNumber, latestReceipt.title, latestReceipt.amount)}
                          className="text-xs font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer truncate"
                        >
                          {latestReceipt.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Mã: {latestReceipt.receiptNumber} • {latestReceipt.paidDate}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenReceiptByNumber(latestReceipt.receiptNumber, latestReceipt.title, latestReceipt.amount)}
                      className="p-2 text-slate-500 hover:text-blue-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors cursor-pointer shrink-0"
                      title="Tải biên lai PDF"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Card 3: Hỗ trợ khoản thu */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Headphones className="w-3.5 h-3.5" />
                </div>
                <h3 className="font-bold text-xs text-slate-900">
                  Hỗ trợ khoản thu
                </h3>
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Subbox 1: Gửi yêu cầu hỗ trợ */}
                <div
                  onClick={() => setIsSupportModalOpen(true)}
                  className="p-3 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                      <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Gửi yêu cầu hỗ trợ</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                      Thắc mắc, đối chiếu, xác nhận thanh toán.
                    </p>
                  </div>
                </div>

                {/* Subbox 2: Liên hệ kế toán */}
                <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Liên hệ kế toán</span>
                    </div>
                    <div className="text-xs font-black text-slate-900 mt-1">
                      0235 3 123 456
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Thứ 2 – Thứ 6 (7:30 – 17:00)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 1: THANH TOÁN KHOẢN THU (VIETQR) ================= */}
      {isQrModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Thanh toán khoản thu</h3>
                  <p className="text-xs text-slate-500">Quét mã VietQR hoặc chuyển khoản 24/7</p>
                </div>
              </div>
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {paymentSuccessNotice ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-base">Thanh toán &amp; gạch nợ thành công!</h4>
                <p className="text-xs text-slate-500">
                  Hệ thống đã đối soát giao dịch <span className="font-bold text-slate-800">{paymentSession?.transactionCode}</span> và phát hành biên lai điện tử.
                </p>
                {paymentStatus?.receiptCode && (
                  <div className="inline-block px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    Mã biên lai: {paymentStatus.receiptCode}
                  </div>
                )}
                <div className="pt-3 flex items-center justify-center gap-2">
                  {paymentStatus?.receiptCode && selectedChild && (
                    <button
                      onClick={() => parentApi.openChildReceiptPrint(selectedChild.studentId, paymentStatus.receiptCode!)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Xem / In biên lai</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setIsQrModalOpen(false);
                      setPaymentSuccessNotice(false);
                      setPayingFeeItem(null);
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ) : isCreatingPayment ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto" />
                <div className="text-xs font-semibold text-slate-600">Đang khởi tạo mã VietQR Napas 24/7...</div>
              </div>
            ) : paymentError && !paymentSession ? (
              <div className="py-8 text-center space-y-3">
                <div className="text-xs font-bold text-rose-600">{paymentError}</div>
                <button
                  onClick={() => setIsQrModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            ) : paymentSession && (
              <div className="mt-4 space-y-3.5 text-xs">
                {/* QR Code Container */}
                <div className="bg-gradient-to-b from-blue-50 to-white p-4 rounded-2xl border border-blue-100 text-center flex flex-col items-center">
                  <div className="flex items-center justify-between w-full mb-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-blue-700 font-bold">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Đang chờ đối soát tự động</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${
                      remainingSeconds <= 60 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      Hết hạn sau: {formatCountdown(remainingSeconds)}
                    </span>
                  </div>
                  {/* Premium Framed VietQR Card */}
                  <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 p-[1.5px] shadow-lg shadow-blue-500/15 my-1">
                    <div className="bg-white rounded-[14.5px] overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-50 via-indigo-50/70 to-sky-50 px-3 py-1.5 border-b border-blue-100/80 flex items-center justify-between gap-6">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-tight text-blue-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          VietQR
                        </span>
                        <span className="text-[9px] font-bold tracking-wider uppercase text-indigo-600/80">
                          napas 247
                        </span>
                      </div>
                      <div className="p-3.5 bg-white">
                        <div className="relative p-2.5 bg-white rounded-xl inline-block">
                          <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-[2.5px] border-l-[2.5px] border-blue-600 rounded-tl-lg" />
                          <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-[2.5px] border-r-[2.5px] border-blue-600 rounded-tr-lg" />
                          <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-[2.5px] border-l-[2.5px] border-blue-600 rounded-bl-lg" />
                          <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-[2.5px] border-r-[2.5px] border-blue-600 rounded-br-lg" />
                          <img
                            src={paymentSession.qrCodeUrl}
                            alt="Mã VietQR Napas 24/7"
                            className="w-40 h-40 object-contain rounded-md"
                          />
                        </div>
                      </div>
                      <div className="bg-slate-50/90 border-t border-slate-100 px-3 py-1.5 flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-600">{paymentSession.bankName}</span>
                        <span className="font-bold text-blue-600">Quét bằng App Ngân hàng</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-900">
                    {paymentSession.feeTitles.length > 1
                      ? `Thanh toán gộp ${paymentSession.feeTitles.length} khoản thu`
                      : (paymentSession.feeTitles[0] || payingFeeItem?.feeName || 'Khoản thu')}
                  </div>
                  <div className="text-xl font-black text-blue-600 mt-0.5">
                    {formatVND(paymentSession.amount)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    Mã đơn: {paymentSession.transactionCode} • Hỗ trợ tất cả ngân hàng &amp; ví điện tử
                  </div>
                </div>

                {/* Bank Details Table */}
                <div className="p-3 bg-slate-50 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Ngân hàng:</span>
                    <span className="font-bold text-slate-900 text-right">{paymentSession.bankName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Số tài khoản:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-blue-600">{paymentSession.bankAccount}</span>
                      <button
                        onClick={() => handleCopy(paymentSession.bankAccount, 'stk')}
                        className="p-1 hover:bg-slate-200 rounded text-slate-500 cursor-pointer"
                        title="Sao chép số tài khoản"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Chủ tài khoản:</span>
                    <span className="font-bold text-slate-900 text-right">{paymentSession.accountName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Nội dung CK:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900">{paymentSession.transferContent}</span>
                      <button
                        onClick={() => handleCopy(paymentSession.transferContent, 'noidung')}
                        className="p-1 hover:bg-slate-200 rounded text-slate-500 cursor-pointer"
                        title="Sao chép nội dung"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {copiedText && (
                  <div className="p-2 bg-emerald-50 text-emerald-700 text-center rounded-lg text-xs font-bold border border-emerald-200">
                    Đã sao chép vào bộ nhớ tạm!
                  </div>
                )}

                {paymentError && (
                  <div className="p-2 bg-rose-50 text-rose-700 text-center rounded-lg text-xs font-bold border border-rose-200">
                    {paymentError}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setIsQrModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    onClick={handleConfirmPaid}
                    disabled={isConfirmingPayment || remainingSeconds === 0}
                    className="px-4 py-2 bg-[#1877F2] hover:bg-blue-600 disabled:opacity-60 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isConfirmingPayment
                        ? 'Đang đối soát...'
                        : (paymentSession.provider === 'payos' ? 'Kiểm tra giao dịch ngay' : 'Xác nhận đã chuyển khoản')}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 2: BIÊN LAI ĐIỆN TỬ (E-RECEIPT) ================= */}
      {activeReceipt && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {/* National header */}
            <div className="text-center pb-4 border-b border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-800">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Độc lập – Tự do – Hạnh phúc
              </div>
              <div className="mt-2 text-base font-black text-slate-900 uppercase tracking-tight">
                BIÊN LAI THU TIỀN ĐIỆN TỬ
              </div>
              <div className="text-[11px] font-semibold text-blue-600 mt-0.5">
                Số: {activeReceipt.receiptNumber}
              </div>
            </div>

            {/* Receipt details */}
            <div className="py-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Đơn vị thu:</span>
                <span className="font-bold text-slate-900">Nhà trường – Hệ thống SOMS</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Người nộp tiền:</span>
                <span className="font-bold text-slate-900">{activeReceipt.payerName || 'Phụ huynh học sinh'} (Phụ huynh)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Thu cho học sinh:</span>
                <span className="font-bold text-slate-900">{activeReceipt.studentName || 'Học sinh'} – Lớp {activeReceipt.className || 'Chưa phân lớp'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Nội dung thu:</span>
                <span className="font-bold text-slate-900">{activeReceipt.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Ngày thu tiền:</span>
                <span className="font-bold text-slate-900">{activeReceipt.paidDate}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-900 font-bold">Số tiền đã thu:</span>
                <span className="text-base font-black text-emerald-600">{formatVND(activeReceipt.amount)}</span>
              </div>

              {/* Digital signature stamp */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="text-[10px] text-slate-400">
                  Ký bởi: Phòng Kế toán &amp; Tài chính<br />
                  Hệ thống SOMS School Operations
                </div>
                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-center text-[10px] font-bold">
                  ✔ ĐÃ KÝ ĐIỆN TỬ
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  if (selectedChild) {
                    parentApi.openChildReceiptPrint(selectedChild.studentId, activeReceipt.receiptNumber);
                  }
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In biên lai</span>
              </button>
              <button
                onClick={() => {
                  if (selectedChild) {
                    parentApi.openChildReceiptPrint(selectedChild.studentId, activeReceipt.receiptNumber);
                  }
                  setActiveReceipt(null);
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>In / Lưu PDF</span>
              </button>
              <button
                onClick={() => setActiveReceipt(null)}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: HƯỚNG DẪN THANH TOÁN ================= */}
      {isGuideModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Building className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Hướng dẫn thanh toán khoản thu</h3>
              </div>
              <button
                onClick={() => setIsGuideModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700">
              {/* Method 1 */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                <h4 className="font-bold text-blue-600 text-xs flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" />
                  <span>Cách 1: Quét mã VietQR (Khuyên dùng)</span>
                </h4>
                <p className="text-[11px] text-slate-600">
                  Mở ứng dụng Mobile Banking của bất kỳ ngân hàng nào, chọn Quét mã QR và quét mã tại mục Khoản thu để tự động điền đúng Số tài khoản, Số tiền và Cú pháp.
                </p>
              </div>

              {/* Method 2 */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                <h4 className="font-bold text-emerald-600 text-xs flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>Cách 2: Chuyển khoản ngân hàng 24/7</span>
                </h4>
                <div className="text-[11px] text-slate-600 space-y-1">
                  <div>• Ngân hàng: <strong>Vietcombank (Chi nhánh Hà Nội)</strong></div>
                  <div>• Số tài khoản: <strong>1029384756</strong></div>
                  <div>• Tên chủ tài khoản: <strong>TRUONG THPT CHUYEN HOC LAI</strong></div>
                  <div>• Cú pháp: <strong>SOMS [Mã HS] [Họ tên học sinh] NOP HOC PHI</strong></div>
                </div>
              </div>

              {/* Method 3 */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                <h4 className="font-bold text-purple-600 text-xs flex items-center gap-1.5">
                  <Building className="w-4 h-4" />
                  <span>Cách 3: Nộp trực tiếp tại Trường</span>
                </h4>
                <p className="text-[11px] text-slate-600">
                  Phụ huynh có thể nộp tiền mặt hoặc quẹt thẻ POS tại <strong>Phòng Kế toán (Phòng 102 - Tầng 1 Dãy A)</strong> từ Thứ 2 đến Thứ 6 (07:30 – 17:00).
                </p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsGuideModalOpen(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: GỬI YÊU CẦU HỖ TRỢ KHOẢN THU ================= */}
      {isSupportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Hỗ trợ khoản thu &amp; học phí</h3>
              </div>
              <button
                onClick={() => setIsSupportModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {supportSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-base">Đã gửi yêu cầu thành công!</h4>
                <p className="text-xs text-slate-500">
                  Phòng Kế toán sẽ liên hệ xác minh và phản hồi cho phụ huynh trong 24h làm việc.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitSupport} className="mt-4 space-y-3.5 text-xs">
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-blue-900 text-[11px]">
                  Học sinh: <strong>{selectedChild?.fullName}</strong> – Lớp {selectedChild?.className}
                  <br />
                  Bộ phận xử lý: <strong>Phòng Kế toán &amp; Tài chính nhà trường</strong>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tiêu đề thắc mắc *</label>
                  <input
                    type="text"
                    required
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="VD: Xác nhận chuyển khoản học phí chưa cập nhật..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nội dung chi tiết *</label>
                  <textarea
                    rows={4}
                    required
                    value={supportContent}
                    onChange={(e) => setSupportContent(e.target.value)}
                    placeholder="Mô tả cụ thể thời gian chuyển khoản, mã giao dịch hoặc thắc mắc đối soát..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 resize-none text-xs"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSupportModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingSupport}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmittingSupport ? 'Đang gửi...' : 'Gửi yêu cầu hỗ trợ'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 5: TOÀN BỘ LỊCH SỬ THANH TOÁN ================= */}
      {isAllHistoryModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Lịch sử thanh toán học phí</h3>
              </div>
              <button
                onClick={() => setIsAllHistoryModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto">
              {feeSummary?.paymentHistory?.map((item) => (
                <div key={item.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">
                      ✔
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500">Ngày {item.date} • Mã BL: {item.receiptNumber}</div>
                    </div>
                  </div>
                  <div className="font-black text-emerald-600 text-xs">
                    {formatVND(item.amount)}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsAllHistoryModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 6: TOÀN BỘ BIÊN LAI ĐIỆN TỬ ================= */}
      {isAllReceiptsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Danh sách biên lai điện tử</h3>
              </div>
              <button
                onClick={() => setIsAllReceiptsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto">
              {feeSummary?.receipts?.map((item) => (
                <div key={item.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center font-black text-[10px] shrink-0">
                      PDF
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500">Mã: {item.receiptNumber} • Ngày thu: {item.paidDate}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-emerald-600">{formatVND(item.amount)}</span>
                    <button
                      onClick={() => {
                        setIsAllReceiptsModalOpen(false);
                        setActiveReceipt(item);
                      }}
                      className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                    >
                      Xem
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsAllReceiptsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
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
