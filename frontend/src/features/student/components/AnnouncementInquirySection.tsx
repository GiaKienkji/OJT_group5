import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  HelpCircle,
  UserCheck,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { AnnouncementInquiry, CreateAnnouncementInquiryInput } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface AnnouncementInquirySectionProps {
  announcementId: string;
  announcementTitle: string;
  authorName?: string;
  senderRoleVi?: string;
}

export const AnnouncementInquirySection: React.FC<AnnouncementInquirySectionProps> = ({
  announcementId,
  authorName = 'Ban Giám Hiệu',
  senderRoleVi
}) => {
  const [inquiries, setInquiries] = useState<AnnouncementInquiry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [questionText, setQuestionText] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    studentApi.getAnnouncementInquiries(announcementId)
      .then((data: AnnouncementInquiry[]) => {
        if (isMounted) setInquiries(data);
      })
      .catch((err) => {
        console.error('Failed to load inquiries', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [announcementId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      setSubmitError('Vui lòng nhập nội dung thắc mắc');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    const payload: CreateAnnouncementInquiryInput = {
      question: questionText.trim(),
      isAnonymous
    };

    try {
      const created = await studentApi.sendAnnouncementInquiry(announcementId, payload);
      setInquiries((prev) => [created, ...prev]);
      setQuestionText('');
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err: any) {
      setSubmitError(err?.message || 'Có lỗi xảy ra khi gửi câu hỏi. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mt-8 border-t border-slate-200/90 pt-6 space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
              <span>Hỏi Đáp & Trao Đổi Trực Tiếp</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                {inquiries.length}
              </span>
            </h4>
            <p className="text-xs text-slate-500">
              Gửi thắc mắc về thông báo tới {senderRoleVi ? `${senderRoleVi} (${authorName})` : authorName}
            </p>
          </div>
        </div>
      </div>

      {/* Question Submission Box */}
      <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/30 border border-indigo-100/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold flex items-center gap-1.5 text-slate-700">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
            Đặt câu hỏi hoặc xin ý kiến giải đáp:
          </span>
          <label className="flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
            />
            <span className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
              <Shield className="w-3 h-3 text-slate-400" /> Gửi ẩn danh
            </span>
          </label>
        </div>

        <textarea
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder={`Em có câu hỏi muốn gửi tới ${authorName}... (Ví dụ: Thưa thầy/cô, lịch kiểm tra bù sẽ diễn ra ở phòng thi nào ạ?)`}
          rows={3}
          className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all resize-none shadow-2xs"
        />

        {submitError && (
          <div className="flex items-center gap-1.5 text-rose-600 text-xs">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {submitSuccess && (
          <div className="flex items-center gap-1.5 text-emerald-600 text-xs animate-in fade-in">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Câu hỏi của em đã được gửi thành công! Thầy/cô sẽ sớm giải đáp.</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <p className="text-[11px] text-slate-400">
            {isAnonymous
              ? 'Thông tin người gửi: Ẩn danh (Học sinh Lớp 11A1)'
              : 'Thông tin người gửi: Nguyễn Minh Anh - Lớp 11A1'}
          </p>

          <button
            type="submit"
            disabled={isSubmitting || !questionText.trim()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Gửi câu hỏi</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Inquiries Thread */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Đang tải danh sách câu hỏi...
          </div>
        ) : inquiries.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400 text-xs">
            Chưa có câu hỏi nào cho thông báo này. Hãy là người đầu tiên gửi thắc mắc!
          </div>
        ) : (
          inquiries.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 transition-all space-y-3 shadow-2xs"
            >
              {/* Question header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    item.isAnonymous ? 'bg-slate-100 text-slate-600' : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {item.isAnonymous ? '?' : item.studentName.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
                      <span>{item.studentName}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                        {item.className}
                      </span>
                      {item.isAnonymous && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-medium flex items-center gap-0.5">
                          <Shield className="w-2.5 h-2.5" /> Ẩn danh
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" /> {item.createdAtFormatted}
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.status === 'answered'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                      : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                  }`}
                >
                  {item.status === 'answered' ? '✓ Đã giải đáp' : '⏳ Chờ phản hồi'}
                </span>
              </div>

              {/* Question Content */}
              <div className="text-xs text-slate-700 leading-relaxed pl-9">
                {item.question}
              </div>

              {/* Teacher Answer Bubble */}
              {item.answer ? (
                <div className="ml-6 sm:ml-9 p-3.5 rounded-xl bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border border-emerald-200/70 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-emerald-800 font-bold">
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Phản hồi từ: {item.answeredBy || authorName}
                    </span>
                    {item.answeredAtFormatted && (
                      <span className="text-slate-400 font-normal">
                        {item.answeredAtFormatted}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {item.answer}
                  </p>
                </div>
              ) : (
                <div className="ml-9 text-[11px] text-slate-400 italic">
                  Thắc mắc đang được chuyển đến bộ phận phụ trách để giải đáp.
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
