using SOMS.Domain.Entities;
using Xunit;

namespace SOMS.UnitTests;

public class SchoolGradeTests
{
    [Theory]
    [InlineData("primary", new[] { 1, 2, 3, 4, 5 })]
    [InlineData("middle", new[] { 6, 7, 8, 9 })]
    [InlineData("high", new[] { 10, 11, 12 })]
    [InlineData("combined", new[] { 6, 7, 8, 9, 10, 11, 12 })]
    [InlineData("primary_middle", new[] { 1, 2, 3, 4, 5, 6, 7, 8, 9 })]
    [InlineData("primary_high", new[] { 1, 2, 3, 4, 5, 10, 11, 12 })]
    [InlineData("primary_middle_high", new[] { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 })]
    public void AllowedGradesFollowSchoolLevels(string level, int[] expected) =>
        Assert.Equal(expected, new School { Level = level }.GradeNumbers());
}
