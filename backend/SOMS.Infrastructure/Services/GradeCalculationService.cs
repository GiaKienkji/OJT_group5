using System.Globalization;
using SOMS.Application.Modules.StudentPortal.Interfaces;

namespace SOMS.Infrastructure.Services;

public class GradeCalculationService : IGradeCalculationService
{
    private static readonly CultureInfo ViCulture = new("vi-VN");

    public double? CalculateSubjectSemesterAverage(
        string? ddgTx1,
        string? ddgTx2,
        string? ddgTx3,
        string? ddgGk,
        string? ddgCk,
        bool isEvaluationOnly = false)
    {
        if (isEvaluationOnly)
        {
            return null; // Môn đánh giá nhận xét không có điểm số
        }

        var txScores = new List<double>();
        if (TryParseScore(ddgTx1, out var tx1)) txScores.Add(tx1);
        if (TryParseScore(ddgTx2, out var tx2)) txScores.Add(tx2);
        if (TryParseScore(ddgTx3, out var tx3)) txScores.Add(tx3);

        bool hasGk = TryParseScore(ddgGk, out var gk);
        bool hasCk = TryParseScore(ddgCk, out var ck);

        if (txScores.Count == 0 && !hasGk && !hasCk)
        {
            return null;
        }

        double totalWeighted = txScores.Sum() + (hasGk ? gk * 2 : 0) + (hasCk ? ck * 3 : 0);
        int totalWeight = txScores.Count + (hasGk ? 2 : 0) + (hasCk ? 3 : 0);

        if (totalWeight == 0) return null;

        double rawAvg = totalWeighted / totalWeight;
        return Math.Round(rawAvg, 1, MidpointRounding.AwayFromZero);
    }

    public double? CalculateSubjectYearAverage(double? sem1Average, double? sem2Average, bool isEvaluationOnly = false)
    {
        if (isEvaluationOnly) return null;

        if (sem1Average.HasValue && sem2Average.HasValue)
        {
            double yearAvg = (sem1Average.Value + 2 * sem2Average.Value) / 3.0;
            return Math.Round(yearAvg, 1, MidpointRounding.AwayFromZero);
        }

        if (sem2Average.HasValue) return sem2Average.Value;
        return sem1Average;
    }

    public (string Evaluation, string EvaluationBadge) EvaluateSubject(double? average, bool isEvaluationOnly = false)
    {
        if (isEvaluationOnly)
        {
            return ("Đạt", "dat");
        }

        if (!average.HasValue)
        {
            return ("Chưa có điểm", "chua_dat");
        }

        double val = average.Value;
        if (val >= 9.0) return ("Xuất sắc", "xuat_sac");
        if (val >= 8.0) return ("Giỏi", "gioi");
        if (val >= 6.5) return ("Khá", "gioi");
        if (val >= 5.0) return ("Đạt", "dat");
        return ("Chưa đạt", "chua_dat");
    }

    public double? CalculateOverallGpa(IEnumerable<double?> subjectScores)
    {
        var valid = subjectScores.Where(s => s.HasValue).Select(s => s!.Value).ToList();
        if (valid.Count == 0) return null;

        double avg = valid.Average();
        return Math.Round(avg, 1, MidpointRounding.AwayFromZero);
    }

    public string DetermineAcademicRank(
        double? overallGpa,
        IEnumerable<double?> numericScores,
        IEnumerable<string> evaluations,
        string conductRank = "Tốt")
    {
        var validScores = numericScores.Where(s => s.HasValue).Select(s => s!.Value).ToList();
        var evalList = evaluations.ToList();

        if (validScores.Count == 0 && evalList.Count == 0)
        {
            return "Đang học";
        }

        bool allPassEvaluations = evalList.All(e => e.Equals("Đạt", StringComparison.OrdinalIgnoreCase) || e.Equals("Đ", StringComparison.OrdinalIgnoreCase));
        double gpa = overallGpa ?? (validScores.Count > 0 ? validScores.Average() : 0.0);

        // Xuất sắc: Điểm TB >= 9.0, không có môn dưới 6.5, ít nhất 6 môn >= 9.0, Hạnh kiểm Tốt
        int countAbove9 = validScores.Count(s => s >= 9.0);
        int countAbove8 = validScores.Count(s => s >= 8.0);
        int countAbove65 = validScores.Count(s => s >= 6.5);
        double minScore = validScores.Count > 0 ? validScores.Min() : 0.0;

        bool isConductGood = conductRank.Equals("Tốt", StringComparison.OrdinalIgnoreCase);

        if (allPassEvaluations && isConductGood && gpa >= 8.8 && countAbove9 >= 4 && minScore >= 6.5)
        {
            return "Xuất sắc";
        }

        // Giỏi: Điểm TB >= 8.0, không có môn dưới 6.5, có từ 6 môn >= 8.0
        if (allPassEvaluations && (isConductGood || conductRank.Equals("Khá", StringComparison.OrdinalIgnoreCase)) && gpa >= 8.0 && countAbove8 >= 4 && minScore >= 6.5)
        {
            return "Giỏi";
        }

        // Khá: Điểm TB >= 6.5, không có môn dưới 5.0
        if (allPassEvaluations && gpa >= 6.5 && countAbove65 >= 4 && minScore >= 5.0)
        {
            return "Khá";
        }

        // Đạt: Điểm TB >= 5.0, không có môn dưới 3.5
        if (gpa >= 5.0 && minScore >= 3.5)
        {
            return "Đạt";
        }

        return "Chưa đạt";
    }

    private static bool TryParseScore(string? input, out double score)
    {
        score = 0;
        if (string.IsNullOrWhiteSpace(input)) return false;

        string normalized = input.Trim().Replace(',', '.');
        return double.TryParse(normalized, NumberStyles.Float, CultureInfo.InvariantCulture, out score);
    }
}
