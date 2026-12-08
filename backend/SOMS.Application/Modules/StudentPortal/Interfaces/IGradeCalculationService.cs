using SOMS.Application.Modules.StudentPortal.DTOs;

namespace SOMS.Application.Modules.StudentPortal.Interfaces;

public interface IGradeCalculationService
{
    /// <summary>
    /// Tính điểm trung bình môn học kỳ theo Thông tư 22/2021/TT-BGDĐT:
    /// ĐTB môn = (Tổng TX + GK*2 + CK*3) / (Số cột TX + 5).
    /// </summary>
    double? CalculateSubjectSemesterAverage(
        string? ddgTx1,
        string? ddgTx2,
        string? ddgTx3,
        string? ddgGk,
        string? ddgCk,
        bool isEvaluationOnly = false);

    /// <summary>
    /// Tính điểm trung bình môn cả năm:
    /// ĐTB môn cả năm = (ĐTB HK I + 2 * ĐTB HK II) / 3.
    /// </summary>
    double? CalculateSubjectYearAverage(double? sem1Average, double? sem2Average, bool isEvaluationOnly = false);

    /// <summary>
    /// Phân loại đánh giá môn học (Xuất sắc, Giỏi, Khá, Đạt, Chưa đạt).
    /// </summary>
    (string Evaluation, string EvaluationBadge) EvaluateSubject(double? average, bool isEvaluationOnly = false);

    /// <summary>
    /// Tính điểm trung bình chung học kỳ hoặc cả năm từ danh sách điểm các môn học.
    /// </summary>
    double? CalculateOverallGpa(IEnumerable<double?> subjectScores);

    /// <summary>
    /// Đánh giá xếp loại học lực học sinh theo quy chế Thông tư 22 của Bộ GD&ĐT.
    /// </summary>
    string DetermineAcademicRank(
        double? overallGpa,
        IEnumerable<double?> numericScores,
        IEnumerable<string> evaluations,
        string conductRank = "Tốt");
}
