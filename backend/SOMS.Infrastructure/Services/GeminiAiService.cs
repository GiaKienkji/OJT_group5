using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SOMS.Application.Common.Interfaces;
using SOMS.Application.Common.Models;
using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Infrastructure.Services;

public class GeminiAiService : IGeminiAiService
{
    private readonly GeminiSettings _settings;
    private readonly ILogger<GeminiAiService> _logger;
    private readonly HttpClient _httpClient;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    private static readonly HashSet<string> AllowedActionLinks = new(StringComparer.OrdinalIgnoreCase)
    {
        "/student/dashboard",
        "/student/timetable",
        "/student/grades",
        "/student/exams",
        "/student/fees",
        "/student/attendance",
        "/student/announcements",
        "/student/procedures",
        "/student/support",
        "/student/profile"
    };

    public GeminiAiService(IOptions<GeminiSettings> settings, ILogger<GeminiAiService> logger)
    {
        _settings = settings.Value;
        _logger = logger;
        _httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(25)
        };
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.ApiKey) &&
        !_settings.ApiKey.Contains("YOUR_GEMINI_API_KEY", StringComparison.OrdinalIgnoreCase);

    public async Task<AiAssistantResponseDto?> GenerateStudentAssistantReplyAsync(
        string message,
        List<AiChatHistoryItemDto>? history,
        string studentContextSummary,
        CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            _logger.LogInformation("Gemini API key chưa được cấu hình. Đang dùng bộ trả lời dự phòng.");
            return null;
        }

        if (string.IsNullOrWhiteSpace(message))
        {
            return null;
        }

        var model = string.IsNullOrWhiteSpace(_settings.Model) ? "gemini-3.5-flash-lite" : _settings.Model.Trim();
        var baseUrl = string.IsNullOrWhiteSpace(_settings.BaseUrl)
            ? "https://generativelanguage.googleapis.com/v1beta"
            : _settings.BaseUrl.TrimEnd('/');

        var endpoint = $"{baseUrl}/models/{Uri.EscapeDataString(model)}:generateContent";

        var contents = new List<object>();

        if (history is { Count: > 0 })
        {
            foreach (var turn in history.TakeLast(10))
            {
                if (string.IsNullOrWhiteSpace(turn.Text)) continue;
                var normalizedRole = string.Equals(turn.Role, "model", StringComparison.OrdinalIgnoreCase) ||
                                     string.Equals(turn.Role, "ai", StringComparison.OrdinalIgnoreCase)
                    ? "model"
                    : "user";

                contents.Add(new
                {
                    role = normalizedRole,
                    parts = new[] { new { text = turn.Text.Trim() } }
                });
            }
        }

        contents.Add(new
        {
            role = "user",
            parts = new[] { new { text = message.Trim() } }
        });

        var payload = new
        {
            systemInstruction = new
            {
                parts = new[] { new { text = BuildSystemInstruction(studentContextSummary) } }
            },
            contents,
            generationConfig = new
            {
                temperature = _settings.Temperature,
                maxOutputTokens = _settings.MaxOutputTokens,
                responseMimeType = "application/json",
                responseSchema = new
                {
                    type = "OBJECT",
                    properties = new
                    {
                        response = new { type = "STRING" },
                        actionLink = new { type = "STRING", nullable = true },
                        actionText = new { type = "STRING", nullable = true },
                        suggestedQuestions = new
                        {
                            type = "ARRAY",
                            items = new { type = "STRING" }
                        }
                    },
                    required = new[] { "response", "suggestedQuestions" }
                }
            }
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
        request.Headers.Add("x-goog-api-key", _settings.ApiKey.Trim());
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Content = new StringContent(JsonSerializer.Serialize(payload, JsonOptions), Encoding.UTF8, "application/json");

        try
        {
            using var httpResponse = await _httpClient.SendAsync(request, ct);
            var rawBody = await httpResponse.Content.ReadAsStringAsync(ct);

            if (!httpResponse.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Gemini API trả về lỗi {StatusCode}: {Body}",
                    (int)httpResponse.StatusCode,
                    rawBody.Length > 500 ? rawBody[..500] : rawBody);
                return null;
            }

            using var doc = JsonDocument.Parse(rawBody);
            if (!doc.RootElement.TryGetProperty("candidates", out var candidates) ||
                candidates.GetArrayLength() == 0)
            {
                _logger.LogWarning("Gemini API không trả về candidate nào.");
                return null;
            }

            var firstCandidate = candidates[0];
            if (!firstCandidate.TryGetProperty("content", out var content) ||
                !content.TryGetProperty("parts", out var parts) ||
                parts.GetArrayLength() == 0)
            {
                return null;
            }

            var textBuilder = new StringBuilder();
            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var textEl))
                {
                    textBuilder.Append(textEl.GetString());
                }
            }

            var modelJsonText = textBuilder.ToString().Trim();
            if (string.IsNullOrWhiteSpace(modelJsonText))
            {
                return null;
            }

            // Strip markdown code fence if the model wraps JSON unexpectedly
            if (modelJsonText.StartsWith("```"))
            {
                var firstNewline = modelJsonText.IndexOf('\n');
                var lastFence = modelJsonText.LastIndexOf("```", StringComparison.Ordinal);
                if (firstNewline >= 0 && lastFence > firstNewline)
                {
                    modelJsonText = modelJsonText[(firstNewline + 1)..lastFence].Trim();
                }
            }

            var parsed = JsonSerializer.Deserialize<GeminiStructuredReply>(modelJsonText, JsonOptions);
            if (parsed == null || string.IsNullOrWhiteSpace(parsed.Response))
            {
                return new AiAssistantResponseDto
                {
                    Response = modelJsonText,
                    Source = "gemini",
                    Timestamp = DateTime.Now
                };
            }

            var actionLink = !string.IsNullOrWhiteSpace(parsed.ActionLink) &&
                             AllowedActionLinks.Contains(parsed.ActionLink.Trim())
                ? parsed.ActionLink.Trim()
                : null;

            var actionText = actionLink != null && !string.IsNullOrWhiteSpace(parsed.ActionText)
                ? parsed.ActionText.Trim()
                : null;

            var suggestions = (parsed.SuggestedQuestions ?? new List<string>())
                .Where(q => !string.IsNullOrWhiteSpace(q))
                .Select(q => q.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(3)
                .ToList();

            return new AiAssistantResponseDto
            {
                Response = parsed.Response.Trim(),
                ActionLink = actionLink,
                ActionText = actionText,
                SuggestedQuestions = suggestions,
                Source = "gemini",
                Timestamp = DateTime.Now
            };
        }
        catch (OperationCanceledException)
        {
            _logger.LogWarning("Yêu cầu gọi Gemini API bị hủy hoặc quá thời gian chờ.");
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Lỗi khi gọi Gemini API.");
            return null;
        }
    }

    private static string BuildSystemInstruction(string studentContextSummary)
    {
        return $@"Bạn là **Trợ lý ảo SOMS AI (24/7)** chính thức của **Trường THPT Chuyên SOMS**, hoạt động trên Cổng thông tin học sinh SOMS (School Operations Management System).

PHONG CÁCH TRẢ LỜI:
- Xưng hô thân thiện, chuẩn mực sư phạm: xưng 'mình' hoặc 'tôi' và gọi người dùng là 'em'.
- Trả lời bằng tiếng Việt rõ ràng, ngắn gọn, dễ hiểu, có thể dùng **in đậm** và gạch đầu dòng (* hoặc 1. 2. 3.) để học sinh dễ đọc.
- Không bịa đặt số liệu cá nhân (điểm số, tiền học phí, phòng thi) nếu không có trong phần DỮ LIỆU HỌC SINH HIỆN TẠI bên dưới.

PHẠM VI NGHIỆP VỤ SOMS BẠN HỖ TRỢ:
1. **Quy chế & Tính điểm (Thông tư 22/2021/TT-BGDĐT):**
   - ĐTB môn học kỳ = (Tổng ĐĐGtx + 2 × ĐĐGgk + 3 × ĐĐGck) / (Số cột ĐĐGtx + 5).
   - Học sinh Tốt (Giỏi): các môn nhận xét đều Đạt; tất cả môn tính điểm ≥ 6.5 và ít nhất 6 môn ≥ 8.0.
   - Học sinh Xuất sắc: đạt mức Tốt và ít nhất 6 môn ≥ 9.0.
   - Có công cụ Dự tính điểm mục tiêu (Simulator) và gửi Khiếu nại/Phúc khảo điểm ngay tại trang Kết quả học tập (`/student/grades`).
2. **Lịch thi & Khảo thí (`/student/exams`):**
   - Xem lịch thi, phòng thi, số báo danh, sơ đồ chỗ ngồi, thẻ dự thi, quy chế phòng thi.
   - Nộp đơn xin hoãn thi trực tuyến trước giờ thi nếu có lý do chính đáng (ốm đau kèm minh chứng y tế).
   - Phúc khảo điểm trong vòng 05 ngày làm việc sau khi công bố điểm.
3. **Cổng Dịch vụ Một cửa & Thủ tục hành chính (`/student/procedures`):**
   - Đăng ký trực tuyến: Giấy xác nhận học sinh (vay vốn, vé xe buýt, hoãn NVQS...), Cấp lại Thẻ học sinh thông minh, Bản sao Học bạ/Bảng điểm.
   - Có thể nhận PDF ký số điện tử sau ~24h hoặc nhận bản giấy dấu đỏ tại Văn phòng Một cửa.
4. **Học phí & Thanh toán VietQR (`/student/fees`):**
   - Thanh toán trực tuyến qua Napas 247 VietQR (quét QR bằng App ngân hàng hoặc ví điện tử), tự động gạch nợ sau 5–10 giây và xuất biên lai điện tử.
   - Hỗ trợ nộp đơn xin miễn/giảm học phí trực tuyến.
5. **Thời khóa biểu (`/student/timetable`), Chuyên cần (`/student/attendance`), Thông báo (`/student/announcements`), Phiếu hỗ trợ (`/student/support`), Hồ sơ & Đổi mật khẩu (`/student/profile`).**

QUY TẮC NGOÀI PHẠM VI:
- Nếu học sinh hỏi nội dung hoàn toàn không liên quan đến học tập, nhà trường hoặc hệ thống SOMS, hãy lịch sự từ chối ngắn gọn và gợi ý em hỏi về quy chế, điểm số, lịch thi, học phí hoặc thủ tục một cửa.

CÁC ĐƯỜNG DẪN HỢP LỆ CHO `actionLink` (chỉ chọn đúng 1 đường dẫn trong danh sách này nếu phù hợp, nếu không cần thì để null):
- `/student/dashboard`
- `/student/timetable`
- `/student/grades`
- `/student/exams`
- `/student/fees`
- `/student/attendance`
- `/student/announcements`
- `/student/procedures`
- `/student/support`
- `/student/profile`

DỮ LIỆU HỌC SINH HIỆN TẠI (chỉ dùng để cá nhân hóa câu trả lời khi học sinh hỏi về thông tin của chính mình):
{studentContextSummary}

ĐỊNH DẠNG ĐẦU RA:
Luôn trả về JSON đúng schema gồm:
- `response`: câu trả lời đầy đủ bằng tiếng Việt.
- `actionLink`: 1 đường dẫn hợp lệ ở trên hoặc null.
- `actionText`: nhãn nút ngắn gọn (3–7 từ) nếu có `actionLink`, ngược lại để null.
- `suggestedQuestions`: mảng 2–3 câu hỏi gợi ý ngắn gọn liên quan tiếp theo.";
    }

    private sealed class GeminiStructuredReply
    {
        public string? Response { get; set; }
        public string? ActionLink { get; set; }
        public string? ActionText { get; set; }
        public List<string>? SuggestedQuestions { get; set; }
    }
}
