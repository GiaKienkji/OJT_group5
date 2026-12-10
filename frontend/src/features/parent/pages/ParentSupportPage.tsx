import React, { useState, useEffect } from 'react';
import { parentApi } from '../services/parentApi';
import { ParentSupportRequest, CreateSupportRequestInput } from '../types/parent.types';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { 
  Headphones, 
  Send, 
  RotateCcw, 
  UploadCloud, 
  Check, 
  Clock, 
  ChevronRight, 
  ChevronDown, 
  Phone, 
  Mail, 
  MapPin, 
  Star, 
  BookOpen, 
  FileText, 
  GraduationCap, 
  Wallet, 
  AlertTriangle, 
  MessageSquare, 
  CheckCircle2, 
  Calendar, 
  HelpCircle, 
  X, 
  FileCheck,
  User,
  Sparkles,
  Paperclip,
  Search
} from 'lucide-react';

export const ParentSupportPage: React.FC = () => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();
  const [requests, setRequests] = useState<ParentSupportRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active filter tab: 'all' | 'processing' | 'responded' | 'closed'
  const [activeFilter, setActiveFilter] = useState<'all' | 'processing' | 'responded' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dynamicFaqs, setDynamicFaqs] = useState<{ q: string; a: string }[]>([]);

  // Currently selected request to view progress stepper
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  // Form inputs
  const [requestType, setRequestType] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Modals & Popups
  const [isFaqModalOpen, setIsFaqModalOpen] = useState<boolean>(false);
  const [selectedFaq, setSelectedFaq] = useState<{ q: string; a: string } | null>(null);
  const [isContactModalOpen, setIsContactModalOpen] = useState<boolean>(false);
  const [contactType, setContactType] = useState<'phone' | 'email' | 'office'>('phone');
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  // Satisfaction rating & two-way reply state
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState<string>('');
  const [ratingSubmitted, setRatingSubmitted] = useState<boolean>(false);
  const [replyText, setReplyText] = useState<string>('');
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [isReplying, setIsReplying] = useState<boolean>(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load support requests when child changes
  useEffect(() => {
    let isMounted = true;
    const fetchRequests = async () => {
      setIsLoading(true);
      try {
        const data = await parentApi.getSupportRequests(selectedChild?.studentId);
        if (isMounted) {
          setRequests(data);
          if (data.length > 0) {
            setSelectedRequestId(data[0].id);
          } else {
            setSelectedRequestId(null);
          }
        }
      } catch (err) {
        console.error('Error fetching support requests:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchRequests();

    const handleRealtime = (evt: Event) => {
      const custom = evt as CustomEvent<{ type?: string; route?: string }>;
      if (custom.detail?.type === 'support_request' || custom.detail?.route === '/parent/support') {
        parentApi.getSupportRequests(selectedChild?.studentId)
          .then(data => {
            if (isMounted) setRequests(data);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('soms-parent-realtime', handleRealtime);

    return () => {
      isMounted = false;
      window.removeEventListener('soms-parent-realtime', handleRealtime);
    };
  }, [selectedChild?.studentId]);

  // Load dynamic FAQs from backend
  useEffect(() => {
    parentApi.getSupportFaqs().then(items => {
      if (items && items.length > 0) {
        setDynamicFaqs(items.map(f => ({ q: f.question, a: f.answer })));
      }
    }).catch(() => {});
  }, []);

  // Filtered requests (status + type + search)
  const filteredRequests = requests.filter(req => {
    if (activeFilter === 'processing' && req.status !== 'processing') return false;
    if (activeFilter === 'responded' && req.status !== 'responded') return false;
    if (activeFilter === 'closed' && req.status !== 'closed') return false;
    if (typeFilter !== 'all' && req.requestType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hit =
        req.requestCode.toLowerCase().includes(q) ||
        req.subject.toLowerCase().includes(q) ||
        req.description.toLowerCase().includes(q) ||
        (req.studentName || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  // Tab counts
  const totalCount = requests.length;
  const processingCount = requests.filter(r => r.status === 'processing').length;
  const respondedCount = requests.filter(r => r.status === 'responded').length;
  const closedCount = requests.filter(r => r.status === 'closed').length;

  // Selected request for progress stepper
  const activeRequest = requests.find(r => r.id === selectedRequestId) || requests[0];

  // Quick category card clicks
  const handleQuickSelectCategory = (type: string, defaultSubj: string) => {
    setRequestType(type);
    setSubject(defaultSubj);
    // Smooth scroll to form if needed
    const formEl = document.getElementById('support-create-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Reset form
  const handleResetForm = () => {
    setRequestType('');
    setSubject('');
    setDescription('');
    setAttachedFile(null);
    showToast('Đã làm mới biểu mẫu tạo yêu cầu.');
  };

  // Submit new request
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestType) {
      showToast('Vui lòng chọn loại yêu cầu.');
      return;
    }
    if (!subject.trim()) {
      showToast('Vui lòng nhập tiêu đề yêu cầu.');
      return;
    }
    if (!description.trim()) {
      showToast('Vui lòng nhập nội dung chi tiết.');
      return;
    }

    setIsSubmitting(true);
    try {
      let uploadedMeta: { attachmentName: string; attachmentSize: string; attachmentUrl: string } | null = null;
      if (attachedFile) {
        uploadedMeta = await parentApi.uploadSupportAttachment(attachedFile);
      }

      const input: CreateSupportRequestInput = {
        studentId: selectedChild?.studentId,
        studentName: selectedChild?.fullName,
        requestType,
        subject: subject.trim(),
        description: description.trim(),
        attachmentName: uploadedMeta?.attachmentName ?? (attachedFile ? attachedFile.name : undefined),
        attachmentUrl: uploadedMeta?.attachmentUrl,
        attachmentSize: uploadedMeta?.attachmentSize
      };

      const newReq = await parentApi.createSupportRequest(input);
      setRequests(prev => [newReq, ...prev]);
      setSelectedRequestId(newReq.id);
      setActiveFilter('all');
      setRequestType('');
      setSubject('');
      setDescription('');
      setAttachedFile(null);
      showToast(`Gửi yêu cầu thành công! Mã YC: ${newReq.requestCode}`);
    } catch (err: unknown) {
      console.error('Error submitting support request:', err);
      const msg = err instanceof Error ? err.message : 'Không thể gửi yêu cầu. Vui lòng thử lại sau.';
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sync rating state with selected request
  useEffect(() => {
    if (activeRequest) {
      setRating(activeRequest.rating || 0);
      setRatingComment(activeRequest.ratingComment || '');
      setRatingSubmitted(Boolean(activeRequest.rating));
    } else {
      setRating(0);
      setRatingComment('');
      setRatingSubmitted(false);
    }
  }, [activeRequest?.id, activeRequest?.rating, activeRequest?.ratingComment]);

  // Helper to replace updated request in list
  const upsertUpdatedRequest = (updated: ParentSupportRequest) => {
    setRequests(prev => prev.map(r => (r.id === updated.id ? updated : r)));
  };

  // Handle star rating (persisted to backend)
  const handleRate = async (starIndex: number, commentOverride?: string) => {
    if (!activeRequest) {
      showToast('Vui lòng chọn một yêu cầu để đánh giá.');
      return;
    }
    setRating(starIndex);
    try {
      const updated = await parentApi.rateSupportRequest(
        activeRequest.id,
        starIndex,
        commentOverride !== undefined ? commentOverride : ratingComment
      );
      upsertUpdatedRequest(updated);
      setRatingSubmitted(true);
      showToast(`Đã lưu đánh giá ${starIndex} sao cho yêu cầu ${activeRequest.requestCode}!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể lưu đánh giá.';
      showToast(msg);
    }
  };

  // Handle sending a 2-way reply
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest || !replyText.trim()) {
      showToast('Vui lòng nhập nội dung phản hồi.');
      return;
    }
    setIsReplying(true);
    try {
      let uploadedMeta: { attachmentName: string; attachmentSize: string; attachmentUrl: string } | null = null;
      if (replyFile) {
        uploadedMeta = await parentApi.uploadSupportAttachment(replyFile);
      }
      const updated = await parentApi.addSupportReply(activeRequest.id, {
        content: replyText.trim(),
        senderRole: 'parent',
        senderName: selectedChild ? `Phụ huynh em ${selectedChild.fullName}` : 'Phụ huynh',
        attachmentName: uploadedMeta?.attachmentName,
        attachmentUrl: uploadedMeta?.attachmentUrl,
        attachmentSize: uploadedMeta?.attachmentSize
      });
      upsertUpdatedRequest(updated);
      setReplyText('');
      setReplyFile(null);
      showToast('Đã gửi phản hồi bổ sung tới nhà trường.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi phản hồi.';
      showToast(msg);
    } finally {
      setIsReplying(false);
    }
  };

  // Handle closing or reopening a request
  const handleCloseRequest = async (requestId: string) => {
    setIsUpdatingStatus(true);
    try {
      const updated = await parentApi.closeSupportRequest(requestId);
      upsertUpdatedRequest(updated);
      showToast(`Đã đóng yêu cầu ${updated.requestCode}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể đóng yêu cầu.';
      showToast(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleReopenRequest = async (requestId: string) => {
    setIsUpdatingStatus(true);
    try {
      const updated = await parentApi.reopenSupportRequest(requestId);
      upsertUpdatedRequest(updated);
      showToast(`Đã mở lại yêu cầu ${updated.requestCode}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể mở lại yêu cầu.';
      showToast(msg);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // FAQs data (prefer backend DB FAQs, fallback to defaults)
  const defaultFaqList = [
    {
      q: 'Cách gửi yêu cầu hỗ trợ, phản ánh',
      a: 'Quý phụ huynh chọn mục "Gửi yêu cầu nhanh" theo chủ đề phù hợp hoặc điền thông tin vào biểu mẫu "Tạo yêu cầu / Phản ánh mới", sau đó đính kèm tài liệu (nếu có) và nhấn nút "Gửi yêu cầu". Nhà trường sẽ lập tức tiếp nhận và phân bổ tới bộ phận chuyên trách.'
    },
    {
      q: 'Thời gian xử lý yêu cầu là bao lâu?',
      a: 'Thời gian xử lý tiêu chuẩn thông thường từ 24 đến 48 giờ làm việc kể từ thời điểm tiếp nhận. Đối với các yêu cầu khẩn cấp (y tế, sự cố an toàn, thủ tục thi cử sát hạn), nhà trường sẽ ưu tiên xử lý trong vòng 4 đến 8 giờ.'
    },
    {
      q: 'Những vấn đề có thể được hỗ trợ',
      a: 'Cổng tiếp nhận hỗ trợ tất cả các vấn đề: Xác nhận hồ sơ học sinh, thắc mắc chương trình học & bảng điểm, đối soát học phí & khoản thu, dịch vụ xe đưa đón, phản ánh cơ sở vật chất lớp học, và đóng góp ý kiến nâng cao chất lượng giáo dục.'
    }
  ];
  const allFaqs = dynamicFaqs.length > 0 ? dynamicFaqs : defaultFaqList;
  const faqList = allFaqs.slice(0, 3);

  return (
    <div className="space-y-4 text-slate-800">
      {/* ================= TOP BANNER ================= */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-50/90 via-sky-50/70 to-indigo-50/40 border border-blue-100/80 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Headphones className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Hỗ trợ & Phản ánh
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Gửi yêu cầu hỗ trợ, phản ánh, góp ý và theo dõi quá trình xử lý từ nhà trường.
              </p>
            </div>
          </div>

          {/* Right Vector Illustration */}
          <div className="hidden lg:flex items-center gap-2 pr-4">
            <div className="relative w-36 h-14 flex items-center justify-end">
              <div className="absolute right-0 top-0 bottom-0 flex items-center">
                <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center border-2 border-white shadow-xs">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="mr-9 px-2.5 py-1 bg-white/90 backdrop-blur-xs rounded-xl shadow-xs border border-blue-100 text-[11px] font-bold text-blue-600 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>Hỗ trợ 24/7</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= CHILD SELECTOR BAR ================= */}
      <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <span className="font-bold text-slate-700">Chọn con em:</span>
          <div className="relative inline-flex items-center">
            {selectedChild?.avatarUrl && (
              <img
                src={selectedChild.avatarUrl}
                alt={selectedChild?.fullName || 'Con em'}
                className="w-5 h-5 rounded-full object-cover absolute left-2 z-10 pointer-events-none"
              />
            )}
            <select
              value={selectedChild?.studentId || ''}
              onChange={(e) => {
                const target = childrenList.find(c => c.studentId === e.target.value);
                if (target) setSelectedChild(target);
              }}
              className="appearance-none bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 font-bold text-xs rounded-xl pl-8 pr-8 py-1.5 focus:outline-none focus:border-blue-500 cursor-pointer transition-colors"
            >
              {childrenList.map((c) => (
                <option key={c.studentId} value={c.studentId}>
                  {c.fullName} – {c.className}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          <span>Hệ thống tiếp nhận đang hoạt động bình thường</span>
        </div>
      </div>

      {/* ================= GỬI YÊU CẦU NHANH (5 QUICK CARDS) ================= */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-[#1877F2] font-black text-sm">⚡</span>
          <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Gửi yêu cầu nhanh
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Card 1: Hỗ trợ thông tin học sinh */}
          <button
            type="button"
            onClick={() => handleQuickSelectCategory('info', 'Hỗ trợ xác nhận thông tin học sinh')}
            className={`p-3 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group hover:shadow-xs ${
              requestType === 'info'
                ? 'bg-purple-50/80 border-purple-400 ring-2 ring-purple-100'
                : 'bg-purple-50/30 border-purple-100/80 hover:bg-purple-50/60 hover:border-purple-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100/70 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 line-clamp-2">
              Hỗ trợ thông tin học sinh
            </span>
          </button>

          {/* Card 2: Thắc mắc về học tập */}
          <button
            type="button"
            onClick={() => handleQuickSelectCategory('academic', 'Thắc mắc về chương trình học tập & kiểm tra')}
            className={`p-3 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group hover:shadow-xs ${
              requestType === 'academic'
                ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-100'
                : 'bg-blue-50/30 border-blue-100/80 hover:bg-blue-50/60 hover:border-blue-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100/70 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 line-clamp-2">
              Thắc mắc về học tập
            </span>
          </button>

          {/* Card 3: Hỗ trợ khoản thu */}
          <button
            type="button"
            onClick={() => handleQuickSelectCategory('fee', 'Thắc mắc & hỗ trợ về các khoản thu học phí')}
            className={`p-3 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group hover:shadow-xs ${
              requestType === 'fee'
                ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-100'
                : 'bg-emerald-50/30 border-emerald-100/80 hover:bg-emerald-50/60 hover:border-emerald-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 line-clamp-2">
              Hỗ trợ khoản thu
            </span>
          </button>

          {/* Card 4: Phản ánh vấn đề */}
          <button
            type="button"
            onClick={() => handleQuickSelectCategory('issue', 'Phản ánh vấn đề cơ sở vật chất & môi trường học')}
            className={`p-3 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group hover:shadow-xs ${
              requestType === 'issue'
                ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-100'
                : 'bg-amber-50/30 border-amber-100/80 hover:bg-amber-50/60 hover:border-amber-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 line-clamp-2">
              Phản ánh vấn đề
            </span>
          </button>

          {/* Card 5: Góp ý nhà trường */}
          <button
            type="button"
            onClick={() => handleQuickSelectCategory('suggestion', 'Góp ý nâng cao chất lượng hoạt động nhà trường')}
            className={`p-3 rounded-2xl border transition-all text-center flex flex-col items-center justify-center gap-2 cursor-pointer group hover:shadow-xs ${
              requestType === 'suggestion'
                ? 'bg-rose-50/80 border-rose-400 ring-2 ring-rose-100'
                : 'bg-rose-50/30 border-rose-100/80 hover:bg-rose-50/60 hover:border-rose-200'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-rose-100/70 text-rose-500 flex items-center justify-center group-hover:scale-105 transition-transform">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 line-clamp-2">
              Góp ý nhà trường
            </span>
          </button>
        </div>
      </div>

      {/* ================= MAIN 3-SECTION GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ================= SECTION 1: TẠO YÊU CẦU / PHẢN ÁNH MỚI (~32%) ================= */}
        <div id="support-create-form" className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex flex-col">
          <div className="flex items-center gap-2 pb-3 mb-3 border-b border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Tạo yêu cầu / Phản ánh mới
            </h2>
          </div>

          <form onSubmit={handleSubmitForm} className="space-y-3.5 text-xs flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Loại yêu cầu */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Loại yêu cầu <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value)}
                    required
                    className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-900 font-medium text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors cursor-pointer"
                  >
                    <option value="">Chọn loại yêu cầu</option>
                    <option value="info">Hỗ trợ thông tin học sinh</option>
                    <option value="academic">Thắc mắc về học tập</option>
                    <option value="fee">Hỗ trợ khoản thu</option>
                    <option value="issue">Phản ánh vấn đề</option>
                    <option value="suggestion">Góp ý nhà trường</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Tiêu đề */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tiêu đề <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="Nhập tiêu đề ngắn gọn, rõ ràng"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
                />
              </div>

              {/* Nội dung chi tiết */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nội dung chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="Mô tả cụ thể vấn đề, yêu cầu hoặc góp ý..."
                  className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 focus:bg-white resize-none transition-colors"
                />
              </div>

              {/* Đính kèm */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Đính kèm (nếu có)
                </label>
                <label className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/20 rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-colors block">
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAttachedFile(e.target.files[0]);
                        showToast(`Đã chọn tệp: ${e.target.files[0].name}`);
                      }
                    }}
                  />
                  <UploadCloud className="w-6 h-6 text-blue-500 mb-1" />
                  <span className="font-bold text-slate-700 text-xs">
                    {attachedFile ? attachedFile.name : 'Kéo thả tệp hoặc nhấn để tải lên'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">
                    (Hình ảnh, PDF, Word – Tối đa 10MB)
                  </span>
                </label>
                {attachedFile && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                    <span className="truncate">{attachedFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachedFile(null)}
                      className="text-slate-400 hover:text-rose-500 font-bold ml-2 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-[#1877F2] hover:bg-blue-600 active:scale-98 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* ================= SECTION 2: DANH SÁCH & TIẾN TRÌNH XỬ LÝ (~42%) ================= */}
        <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
          {/* Box 1: Danh sách yêu cầu của tôi */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Danh sách yêu cầu của tôi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Tất cả yêu cầu</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Search & Type Filter */}
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo mã YC, tiêu đề, nội dung..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:border-blue-400 cursor-pointer"
              >
                <option value="all">Tất cả phân loại</option>
                <option value="info">Thông tin HS</option>
                <option value="academic">Học tập</option>
                <option value="fee">Khoản thu</option>
                <option value="issue">Phản ánh</option>
                <option value="suggestion">Góp ý</option>
              </select>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                  activeFilter === 'all'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('processing')}
                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  activeFilter === 'processing'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Đang xử lý ({processingCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('responded')}
                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  activeFilter === 'responded'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Check className="w-3 h-3 text-emerald-500" />
                <span>Đã phản hồi ({respondedCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('closed')}
                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                  activeFilter === 'closed'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Đã đóng ({closedCount})
              </button>
            </div>

            {/* Request Items List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">Đang tải danh sách yêu cầu...</div>
              ) : filteredRequests.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Không có yêu cầu nào trong mục này.</div>
              ) : (
                filteredRequests.map((req) => {
                  const isSelected = activeRequest?.id === req.id;
                  return (
                    <div
                      key={req.id}
                      onClick={() => setSelectedRequestId(req.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-blue-50/40 border-blue-300 ring-1 ring-blue-200 shadow-xs'
                          : 'bg-white border-slate-200/80 hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Icon by request type */}
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          req.requestType === 'info' ? 'bg-blue-100/70 text-blue-600' :
                          req.requestType === 'fee' ? 'bg-emerald-100/70 text-emerald-600' :
                          req.requestType === 'issue' ? 'bg-amber-100/70 text-amber-600' :
                          req.requestType === 'suggestion' ? 'bg-rose-100/70 text-rose-500' :
                          'bg-indigo-100/70 text-indigo-600'
                        }`}>
                          {req.requestType === 'info' && <GraduationCap className="w-4 h-4" />}
                          {req.requestType === 'fee' && <Wallet className="w-4 h-4" />}
                          {req.requestType === 'issue' && <AlertTriangle className="w-4 h-4" />}
                          {req.requestType === 'suggestion' && <MessageSquare className="w-4 h-4" />}
                          {req.requestType === 'academic' && <GraduationCap className="w-4 h-4" />}
                        </div>

                        {/* Title & Metadata */}
                        <div className="min-w-0">
                          <h3 className="font-bold text-xs text-slate-900 truncate">
                            {req.subject}
                          </h3>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Mã YC: <span className="font-semibold text-slate-600">{req.requestCode}</span> | Ngày gửi: {req.createdAt}
                          </p>
                        </div>
                      </div>

                      {/* Status Badge & Chevron */}
                      <div className="flex items-center gap-2 shrink-0">
                        {req.status === 'processing' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center gap-1">
                            <span>⏳</span> Đang xử lý
                          </span>
                        )}
                        {req.status === 'responded' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center gap-1">
                            <span>✔</span> Đã phản hồi
                          </span>
                        )}
                        {req.status === 'closed' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1">
                            <span>✔</span> Đã đóng
                          </span>
                        )}
                        <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-blue-600 translate-x-0.5' : 'text-slate-400'}`} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Box 2: Tiến trình xử lý yêu cầu: {activeRequest?.requestCode} */}
          {activeRequest && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Tiến trình xử lý yêu cầu: <span className="text-[#1877F2]">{activeRequest.requestCode}</span>
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  {activeRequest.status === 'closed' ? (
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => handleReopenRequest(activeRequest.id)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Mở lại YC
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => handleCloseRequest(activeRequest.id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Đóng YC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsDetailModalOpen(true)}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer"
                  >
                    Xem chi tiết {(activeRequest.replies?.length || 0) > 0 ? `(${activeRequest.replies?.length})` : ''}
                  </button>
                </div>
              </div>

              {/* 4-Step Horizontal Progress Stepper */}
              <div className="relative flex items-center justify-between px-2 py-2">
                {/* Connecting Lines */}
                <div className="absolute top-5 left-8 right-8 h-0.5 bg-slate-200 -z-0" />
                <div 
                  className="absolute top-5 left-8 h-0.5 bg-blue-500 -z-0 transition-all duration-300"
                  style={{
                    width:
                      activeRequest.status === 'closed'
                        ? '86%'
                        : activeRequest.status === 'responded'
                        ? '62%'
                        : '38%'
                  }}
                />

                {/* Step 1: Đã tiếp nhận */}
                <div className="flex flex-col items-center text-center relative z-10 w-20">
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs font-bold text-xs ring-4 ring-white">
                    <Check className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 mt-1.5">Đã tiếp nhận</span>
                  <span className="text-[10px] text-slate-400">
                    {activeRequest.progressSteps?.[0]?.timestamp || activeRequest.createdAt || 'Đã ghi nhận'}
                  </span>
                </div>

                {/* Step 2: Đang xử lý */}
                <div className="flex flex-col items-center text-center relative z-10 w-20">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shadow-xs font-bold text-xs ring-4 ring-white ${
                    activeRequest.status === 'processing'
                      ? 'bg-blue-600 text-white animate-pulse'
                      : 'bg-emerald-500 text-white'
                  }`}>
                    {activeRequest.status === 'processing' ? '•••' : <Check className="w-4 h-4" />}
                  </div>
                  <span className="text-xs font-bold text-slate-800 mt-1.5">Đang xử lý</span>
                  <span className="text-[10px] text-slate-400">
                    {activeRequest.progressSteps?.[1]?.timestamp || 'Đang xử lý'}
                  </span>
                </div>

                {/* Step 3: Phản hồi */}
                <div className="flex flex-col items-center text-center relative z-10 w-20">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-white ${
                    activeRequest.status === 'responded' || activeRequest.status === 'closed'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}>
                    {activeRequest.status === 'responded' || activeRequest.status === 'closed' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      '3'
                    )}
                  </div>
                  <span className="text-xs font-bold text-slate-800 mt-1.5">Phản hồi</span>
                  <span className="text-[10px] text-slate-400">
                    {activeRequest.progressSteps?.[2]?.timestamp || 'Chờ phản hồi'}
                  </span>
                </div>

                {/* Step 4: Hoàn tất */}
                <div className="flex flex-col items-center text-center relative z-10 w-20">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-white ${
                    activeRequest.status === 'closed'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}>
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 mt-1.5">Hoàn tất</span>
                  <span className="text-[10px] text-slate-400">
                    {activeRequest.status === 'closed' ? 'Đã đóng' : 'Chờ hoàn tất'}
                  </span>
                </div>
              </div>

              {/* Response Note if present */}
              {activeRequest.responseNote && (
                <div className="mt-3 p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-600 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800">Phản hồi từ nhà trường: </span>
                    <span>{activeRequest.responseNote}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ================= SECTION 3: HƯỚNG DẪN & LIÊN HỆ & ĐÁNH GIÁ (~26%) ================= */}
        <div className="lg:col-span-3 space-y-4">
          {/* Card 1: Hướng dẫn & Câu hỏi thường gặp */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
              <BookOpen className="w-4 h-4 text-[#1877F2]" />
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Hướng dẫn & Câu hỏi thường gặp
              </h2>
            </div>

            <div className="space-y-2">
              {faqList.map((faq, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setSelectedFaq(faq);
                    setIsFaqModalOpen(true);
                  }}
                  className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all text-left flex items-center justify-between gap-2 cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      {index === 0 && <Star className="w-3.5 h-3.5" />}
                      {index === 1 && <Calendar className="w-3.5 h-3.5" />}
                      {index === 2 && <HelpCircle className="w-3.5 h-3.5" />}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
                      {faq.q}
                    </span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setSelectedFaq(faqList[0]);
                  setIsFaqModalOpen(true);
                }}
                className="w-full pt-1 text-center text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Xem thêm câu hỏi thường gặp</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Card 2: Kênh liên hệ nhà trường */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
              <Phone className="w-4 h-4 text-[#1877F2]" />
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Kênh liên hệ nhà trường
              </h2>
            </div>

            <div className="space-y-2 text-xs">
              {/* Điện thoại */}
              <div className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs">0235 3 123 456</h3>
                    <p className="text-[10px] text-slate-500">Giờ hành chính: Thứ 2 – Thứ 6 (7:30 – 17:00)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setContactType('phone');
                    setIsContactModalOpen(true);
                  }}
                  className="w-7 h-7 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Email */}
              <button
                type="button"
                onClick={() => {
                  setContactType('email');
                  setIsContactModalOpen(true);
                }}
                className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-200 transition-all text-left flex items-center justify-between gap-2 cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs group-hover:text-blue-600 transition-colors">
                      hotro@nguyentrai.edu.vn
                    </h3>
                    <p className="text-[10px] text-slate-500">Phản hồi trong 24 giờ</p>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
              </button>

              {/* Phòng hành chính */}
              <button
                type="button"
                onClick={() => {
                  setContactType('office');
                  setIsContactModalOpen(true);
                }}
                className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-200 transition-all text-left flex items-center justify-between gap-2 cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs group-hover:text-blue-600 transition-colors">
                      Bộ phận hỗ trợ phụ huynh
                    </h3>
                    <p className="text-[10px] text-slate-500">Phòng Hành chính – Tầng 1, Nhà A</p>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
              </button>
            </div>
          </div>

          {/* Card 3: Đánh giá chất lượng hỗ trợ */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2 mb-2 border-b border-slate-100">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Đánh giá chất lượng hỗ trợ
              </h2>
            </div>

            <p className="text-xs text-slate-600 mb-3">
              {activeRequest
                ? `Đánh giá cho yêu cầu ${activeRequest.requestCode}:`
                : 'Bạn hài lòng với quá trình xử lý yêu cầu của nhà trường?'}
            </p>

            <div className="flex items-center justify-between gap-2">
              {/* Star Rating Buttons */}
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRate(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 text-slate-300 hover:scale-125 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {/* Document with Pen Icon Graphic */}
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                <FileCheck className="w-6 h-6 stroke-[1.8]" />
              </div>
            </div>

            {activeRequest && rating > 0 && (
              <div className="mt-3 flex items-center gap-1.5">
                <input
                  type="text"
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="Nhận xét thêm (không bắt buộc)..."
                  className="flex-1 px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
                />
                <button
                  type="button"
                  onClick={() => handleRate(rating, ratingComment)}
                  className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  Lưu
                </button>
              </div>
            )}

            {ratingSubmitted && (
              <p className="mt-2 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
                ✔ Đã lưu đánh giá {rating}/5 sao{ratingComment ? `: "${ratingComment}"` : '!'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ================= MODAL: FAQ DETAILS ================= */}
      {isFaqModalOpen && selectedFaq && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">Câu hỏi thường gặp</h3>
              </div>
              <button
                onClick={() => setIsFaqModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <h4 className="font-bold text-slate-900 text-sm flex items-start gap-2">
                <span className="text-blue-600">Q:</span>
                <span>{selectedFaq.q}</span>
              </h4>
              <div className="p-3.5 bg-slate-50 rounded-xl text-xs text-slate-700 leading-relaxed">
                <p>{selectedFaq.a}</p>
              </div>
              {allFaqs.length > 1 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-bold text-slate-500 mb-2">Các câu hỏi khác:</p>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {allFaqs.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedFaq(item)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          selectedFaq.q === item.q
                            ? 'bg-blue-50 text-blue-700 font-bold'
                            : 'hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        • {item.q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsFaqModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: LIÊN HỆ ================= */}
      {isContactModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95 duration-150">
            <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
              {contactType === 'phone' && <Phone className="w-7 h-7" />}
              {contactType === 'email' && <Mail className="w-7 h-7" />}
              {contactType === 'office' && <MapPin className="w-7 h-7" />}
            </div>

            <h3 className="font-bold text-slate-900 text-base mb-1">
              {contactType === 'phone' && 'Tổng đài hỗ trợ'}
              {contactType === 'email' && 'Gửi thư hỗ trợ'}
              {contactType === 'office' && 'Văn phòng hỗ trợ'}
            </h3>

            <div className="my-4 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              {contactType === 'phone' && (
                <>
                  <p className="text-base font-black text-slate-900">0235 3 123 456</p>
                  <p className="text-[11px] text-slate-500">Giờ hành chính: Thứ 2 – Thứ 6 (7:30 – 17:00)</p>
                </>
              )}
              {contactType === 'email' && (
                <>
                  <p className="text-sm font-bold text-blue-600">hotro@nguyentrai.edu.vn</p>
                  <p className="text-[11px] text-slate-500">Phản hồi và tiếp nhận thư trong vòng 24 giờ</p>
                </>
              )}
              {contactType === 'office' && (
                <>
                  <p className="text-sm font-bold text-slate-900">Phòng Hành chính – Tầng 1, Nhà A</p>
                  <p className="text-[11px] text-slate-500">Văn phòng Nhà trường – Hệ thống SOMS</p>
                </>
              )}
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setIsContactModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
              {contactType === 'phone' && (
                <a
                  href="tel:02353123456"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  Gọi ngay
                </a>
              )}
              {contactType === 'email' && (
                <a
                  href="mailto:hotro@nguyentrai.edu.vn"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors"
                >
                  Mở ứng dụng thư
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: CHI TIẾT YÊU CẦU ================= */}
      {isDetailModalOpen && activeRequest && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Chi tiết & Trao đổi yêu cầu</h3>
                  <p className="text-[11px] text-slate-400">Mã yêu cầu: {activeRequest.requestCode}</p>
                </div>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs overflow-y-auto pr-1 flex-1">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
                {activeRequest.studentName && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Học sinh:</span>
                    <span className="font-bold text-slate-900">{activeRequest.studentName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Phân loại:</span>
                  <span className="font-bold text-slate-900">{activeRequest.requestTypeTextVi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ngày gửi:</span>
                  <span className="font-bold text-slate-900">{activeRequest.createdAt}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trạng thái:</span>
                  <span className="font-bold text-blue-600">{activeRequest.statusTextVi}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-1">Tiêu đề:</h4>
                <p className="font-semibold text-slate-900 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                  {activeRequest.subject}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-1">Nội dung chi tiết:</h4>
                <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60 leading-relaxed">
                  {activeRequest.description}
                </p>
              </div>

              {activeRequest.attachmentName && (
                <div>
                  <h4 className="font-bold text-slate-800 mb-1">Tệp đính kèm:</h4>
                  <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="font-medium text-slate-800 truncate">{activeRequest.attachmentName}</span>
                      {activeRequest.attachmentSize && (
                        <span className="text-[10px] text-slate-400 shrink-0">({activeRequest.attachmentSize})</span>
                      )}
                    </div>
                    {activeRequest.attachmentUrl && (
                      <a
                        href={activeRequest.attachmentUrl}
                        download={activeRequest.attachmentName}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-[11px] shrink-0 transition-colors"
                      >
                        Tải xuống
                      </a>
                    )}
                  </div>
                </div>
              )}

              {activeRequest.responseNote && (
                <div>
                  <h4 className="font-bold text-emerald-800 mb-1">Phản hồi chính thức từ nhà trường:</h4>
                  <p className="text-emerald-900 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200/60 leading-relaxed">
                    {activeRequest.responseNote}
                  </p>
                </div>
              )}

              {/* Luồng trao đổi 2 chiều */}
              <div className="pt-2 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                  <span>Lịch sử trao đổi ({activeRequest.replies?.length || 0})</span>
                </h4>

                {(activeRequest.replies?.length || 0) === 0 ? (
                  <p className="text-[11px] text-slate-400 italic bg-slate-50 p-2.5 rounded-xl">
                    Chưa có tin nhắn bổ sung. Phụ huynh có thể gửi thêm thông tin hoặc câu hỏi bên dưới.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {activeRequest.replies!.map(rep => {
                      const isSchool = rep.senderRole === 'school';
                      return (
                        <div
                          key={rep.id}
                          className={`p-2.5 rounded-xl border ${
                            isSchool
                              ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950'
                              : 'bg-blue-50/60 border-blue-200/80 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className={`font-bold text-[11px] ${isSchool ? 'text-emerald-700' : 'text-blue-700'}`}>
                              {rep.senderName}
                            </span>
                            <span className="text-[10px] text-slate-400">{rep.createdAt}</span>
                          </div>
                          <p className="leading-relaxed whitespace-pre-wrap">{rep.content}</p>
                          {rep.attachmentName && (
                            <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                              <Paperclip className="w-3 h-3 text-slate-500" />
                              <span className="truncate">{rep.attachmentName}</span>
                              {rep.attachmentUrl && (
                                <a
                                  href={rep.attachmentUrl}
                                  download={rep.attachmentName}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-600 font-bold underline"
                                >
                                  Tải
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Form gửi phản hồi bổ sung */}
                <form onSubmit={handleSendReply} className="mt-3 space-y-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập phản hồi bổ sung gửi tới nhà trường..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-400 text-xs resize-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>{replyFile ? replyFile.name : 'Đính kèm tệp'}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={isReplying || !replyText.trim()}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isReplying ? 'Đang gửi...' : 'Gửi phản hồi'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
              <div>
                {activeRequest.status === 'closed' ? (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleReopenRequest(activeRequest.id)}
                    className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Mở lại yêu cầu
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleCloseRequest(activeRequest.id)}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Đánh dấu hoàn tất & Đóng
                  </button>
                )}
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TOAST NOTIFICATION ================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold animate-in slide-in-from-bottom duration-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};