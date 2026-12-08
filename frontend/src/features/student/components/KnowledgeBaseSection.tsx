import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Clock,
  ThumbsUp,
  ThumbsDown,
  ChevronRight,
  X,
  Printer,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Share2
} from 'lucide-react';
import { KnowledgeBaseArticle } from '../types/student.types';
import { studentApi } from '../services/studentApi';

const CATEGORIES = [
  { key: 'all', label: 'Tất cả chủ đề', icon: BookOpen },
  { key: 'regulations', label: 'Quy chế & Đào tạo', icon: CheckCircle2 },
  { key: 'exams', label: 'Khảo thí & Lịch thi', icon: Clock },
  { key: 'fees', label: 'Học phí & Tài chính', icon: Sparkles },
  { key: 'administrative', label: 'Dịch vụ Một cửa', icon: BookOpen },
  { key: 'security', label: 'Tài khoản & An toàn số', icon: AlertCircle }
];

export const KnowledgeBaseSection: React.FC = () => {
  const [articles, setArticles] = useState<KnowledgeBaseArticle[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeBaseArticle | null>(null);
  const [voteFeedback, setVoteFeedback] = useState<string | null>(null);

  const fetchArticles = async () => {
    setIsLoading(true);
    try {
      const data = await studentApi.getKnowledgeArticles(selectedCategory, searchQuery);
      if (data && data.length > 0) {
        setArticles(data);
      }
    } catch {
      // Keep existing or fallback
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [selectedCategory]);

  const filteredArticles = useMemo(() => {
    if (!searchQuery.trim()) return articles;
    const q = searchQuery.toLowerCase().trim();
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [articles, searchQuery]);

  const handleVote = async (isHelpful: boolean) => {
    if (!selectedArticle) return;
    try {
      const updated = await studentApi.rateKnowledgeArticle(selectedArticle.id, { isHelpful });
      setSelectedArticle(updated);
      setArticles((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setVoteFeedback(
        isHelpful
          ? 'Cảm ơn em đã gửi phản hồi! Đánh giá này giúp cải thiện cẩm nang học đường.'
          : 'Cảm ơn em đã góp ý! Ban biên tập nhà trường sẽ rà soát và bổ sung chi tiết.'
      );
      setTimeout(() => setVoteFeedback(null), 4000);
    } catch {
      setVoteFeedback('Lỗi khi gửi phản hồi, vui lòng thử lại.');
    }
  };

  const handleShare = (article: KnowledgeBaseArticle) => {
    navigator.clipboard.writeText(window.location.href);
    setVoteFeedback(`Đã sao chép liên kết cẩm nang "${article.title}" vào clipboard!`);
    setTimeout(() => setVoteFeedback(null), 3500);
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Header Banner & Search Box */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg shadow-blue-500/10">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-xs">
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            <span>Cổng Tri thức & Cẩm nang Học đường 360</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
            Cẩm nang Hướng dẫn & Quy chế Trường THPT SOMS
          </h2>
          <p className="text-xs sm:text-sm text-blue-100 font-normal leading-relaxed">
            Tra cứu nhanh các thông tư của Bộ GD&ĐT, công thức tính điểm học kỳ, quy chế phòng thi,
            hướng dẫn thanh toán học phí VietQR và thủ tục cấp giấy tờ một cửa trực tuyến.
          </p>

          {/* Search Input */}
          <div className="pt-2">
            <div className="relative max-w-lg">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm cẩm nang (ví dụ: Thông tư 22, hoãn thi, VietQR, giấy xác nhận...)"
                className="w-full pl-10 pr-9 py-3 bg-white text-slate-900 rounded-2xl text-xs sm:text-sm font-semibold outline-none shadow-md placeholder:text-slate-400 focus:ring-2 focus:ring-amber-300"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Decorative background shape */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none flex items-center justify-center">
          <BookOpen className="w-72 h-72 text-white -rotate-12" />
        </div>
      </div>

      {/* 2. Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Articles Grid */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold">Đang tải danh mục cẩm nang...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h4 className="font-bold text-slate-800 text-sm">Không tìm thấy bài viết phù hợp</h4>
          <p className="text-xs text-slate-400">
            Vui lòng thử tìm với từ khóa khác hoặc chọn xem tất cả chủ đề.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((article) => (
            <div
              key={article.id}
              onClick={() => setSelectedArticle(article)}
              className="bg-white rounded-3xl border border-slate-100 p-5 shadow-2xs hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between group cursor-pointer space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[10px] font-extrabold tracking-wide uppercase">
                    {article.categoryVi}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{article.readTimeMinutes} phút đọc</span>
                  </div>
                </div>

                <h3 className="font-extrabold text-slate-900 text-sm leading-snug group-hover:text-blue-600 transition-colors line-clamp-2">
                  {article.title}
                </h3>

                <p className="text-xs text-slate-500 leading-relaxed font-normal line-clamp-3">
                  {article.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                  <ThumbsUp className="w-3 h-3" />
                  <span>{article.helpfulCount} hữu ích</span>
                </div>

                <div className="flex items-center gap-1 text-blue-600 font-bold text-xs group-hover:translate-x-0.5 transition-transform">
                  <span>Đọc cẩm nang</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Article Detail Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] animate-zoom-in my-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-blue-50/70 via-indigo-50/30 to-white shrink-0">
              <div className="min-w-0 pr-4 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-black uppercase">
                    {selectedArticle.categoryVi}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{selectedArticle.readTimeMinutes} phút đọc</span>
                  </span>
                </div>
                <h2 className="font-black text-slate-900 text-base sm:text-lg leading-snug">
                  {selectedArticle.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body / Article Content */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
              {/* Toast Feedback inside modal */}
              {voteFeedback && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-700 font-semibold flex items-center gap-2 animate-fade-in">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{voteFeedback}</span>
                </div>
              )}

              {/* Render article sections cleanly */}
              <div className="space-y-4 whitespace-pre-line text-slate-800 font-normal leading-relaxed">
                {selectedArticle.content}
              </div>

              {/* Tags */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400">Từ khóa:</span>
                {selectedArticle.tags.map((t, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    #{t}
                  </span>
                ))}
              </div>

              {/* Was this article helpful? (CSAT Interactive Voting) */}
              <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                    Cẩm nang này có hữu ích với em không?
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {selectedArticle.helpfulCount} học sinh nhận xét hữu ích
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleVote(true)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedArticle.userVoted === 'helpful'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Có, rất hữu ích</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVote(false)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedArticle.userVoted === 'not_helpful'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5 text-rose-500" />
                    <span>Chưa đủ</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShare(selectedArticle)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Chia sẻ</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>In cẩm nang</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition-all shadow-xs"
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
