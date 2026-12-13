using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using SOMS.Application.Modules.ParentPortal.DTOs;
using SOMS.Application.Modules.ParentPortal.Interfaces;
using SOMS.Application.Modules.StudentPortal.DTOs;
using SOMS.Application.Modules.StudentPortal.Interfaces;
using Xunit;

namespace SOMS.UnitTests;

public class MessagingAndSupportPortalTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public MessagingAndSupportPortalTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClient(
        Mock<IStudentPortalService>? studentMock = null,
        Mock<IParentPortalService>? parentMock = null)
    {
        return _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.ConfigureTestServices(services =>
            {
                if (studentMock != null)
                {
                    services.RemoveAll<IStudentPortalService>();
                    services.AddScoped(_ => studentMock.Object);
                }

                if (parentMock != null)
                {
                    services.RemoveAll<IParentPortalService>();
                    services.AddScoped(_ => parentMock.Object);
                }

                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = MsgSupportTestAuthHandler.SchemeName;
                    options.DefaultChallengeScheme = MsgSupportTestAuthHandler.SchemeName;
                    options.DefaultForbidScheme = MsgSupportTestAuthHandler.SchemeName;
                }).AddScheme<AuthenticationSchemeOptions, MsgSupportTestAuthHandler>(
                    MsgSupportTestAuthHandler.SchemeName, _ => { });
            });
        }).CreateClient();
    }

    private static HttpRequestMessage CreateRequest(
        HttpMethod method,
        string url,
        Guid? userId = null,
        string? role = null,
        object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (role != null) request.Headers.Add(MsgSupportTestAuthHandler.RoleHeader, role);
        if (userId.HasValue) request.Headers.Add(MsgSupportTestAuthHandler.UserIdHeader, userId.Value.ToString());
        if (body != null) request.Content = JsonContent.Create(body);
        return request;
    }

    [Theory]
    [InlineData("GET", "/api/parent/messages/conversations")]
    [InlineData("GET", "/api/parent/messages")]
    [InlineData("POST", "/api/parent/messages")]
    [InlineData("POST", "/api/parent/messages/teacher-reply")]
    [InlineData("GET", "/api/parent/support-requests")]
    [InlineData("POST", "/api/parent/support-requests")]
    [InlineData("GET", "/api/student/support-requests")]
    [InlineData("POST", "/api/student/support-requests")]
    public async Task MessagingAndSupportEndpoints_WhenUnauthenticated_Return401Unauthorized(string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        object? body = url.EndsWith("/messages") || url.EndsWith("/teacher-reply")
            ? new SendTeacherMessageDto { StudentId = Guid.NewGuid(), Message = "Xin chào" }
            : url.EndsWith("/support-requests") && method == "POST"
                ? new CreateParentSupportRequestDto { Subject = "Hỗ trợ", Description = "Nội dung" }
                : null;

        using var request = CreateRequest(new HttpMethod(method), url, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("student", "GET", "/api/parent/messages")]
    [InlineData("student", "POST", "/api/parent/messages")]
    [InlineData("parent", "POST", "/api/parent/messages/teacher-reply")]
    [InlineData("student", "GET", "/api/parent/support-requests")]
    [InlineData("parent", "GET", "/api/student/support-requests")]
    [InlineData("teacher", "POST", "/api/student/support-requests")]
    public async Task MessagingAndSupportEndpoints_WhenWrongRole_Return403Forbidden(string role, string method, string url)
    {
        using var client = CreateClient(
            new Mock<IStudentPortalService>(MockBehavior.Strict),
            new Mock<IParentPortalService>(MockBehavior.Strict));
        object? body = url.EndsWith("/messages") || url.EndsWith("/teacher-reply")
            ? new SendTeacherMessageDto { StudentId = Guid.NewGuid(), Message = "Xin chào" }
            : url.EndsWith("/support-requests") && method == "POST"
                ? new CreateSupportRequestDto { Subject = "Hỗ trợ", Description = "Nội dung" }
                : null;

        using var request = CreateRequest(new HttpMethod(method), url, userId: Guid.NewGuid(), role: role, body: body);

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task ParentGetMessages_ForUnlinkedStudent_Returns403Forbidden()
    {
        var parentId = Guid.NewGuid();
        var linkedStudentId = Guid.NewGuid();
        var otherStudentId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedStudentId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Get,
            $"/api/parent/messages?studentId={otherStudentId}",
            userId: parentId,
            role: "parent");

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        parentMock.Verify(
            s => s.GetTeacherMessagesAsync(It.IsAny<Guid>(), It.IsAny<Guid?>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task ParentSendMessage_ForUnlinkedStudent_Returns403Forbidden()
    {
        var parentId = Guid.NewGuid();
        var linkedStudentId = Guid.NewGuid();
        var otherStudentId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedStudentId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/messages",
            userId: parentId,
            role: "parent",
            body: new SendTeacherMessageDto
            {
                StudentId = otherStudentId,
                TeacherId = "t1",
                Message = "Thử gửi tin nhắn cho học sinh ngoài phạm vi"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        parentMock.Verify(
            s => s.SendTeacherMessageAsync(It.IsAny<Guid>(), It.IsAny<SendTeacherMessageDto>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task ParentCreateSupportRequest_ForUnlinkedStudent_Returns403Forbidden()
    {
        var parentId = Guid.NewGuid();
        var linkedStudentId = Guid.NewGuid();
        var otherStudentId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = linkedStudentId, FullName = "Con Hợp Lệ" } });

        using var client = CreateClient(parentMock: parentMock);
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/support-requests",
            userId: parentId,
            role: "parent",
            body: new CreateParentSupportRequestDto
            {
                StudentId = otherStudentId,
                Subject = "Kiến nghị ngoài phạm vi",
                Description = "Nội dung kiểm thử"
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        parentMock.Verify(
            s => s.CreateSupportRequestAsync(It.IsAny<Guid>(), It.IsAny<CreateParentSupportRequestDto>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task ParentSendMessage_WhenEmptyMessage_Returns400BadRequest()
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(
            HttpMethod.Post,
            "/api/parent/messages",
            userId: Guid.NewGuid(),
            role: "parent",
            body: new SendTeacherMessageDto
            {
                StudentId = Guid.NewGuid(),
                Message = "   "
            });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentRateSupportRequest_WhenOutOfRange_Returns400BadRequest()
    {
        using var client = CreateClient(parentMock: new Mock<IParentPortalService>(MockBehavior.Strict));
        using var request = CreateRequest(
            HttpMethod.Post,
            $"/api/parent/support-requests/{Guid.NewGuid()}/rate",
            userId: Guid.NewGuid(),
            role: "parent",
            body: new RateSupportRequestDto { Rating = 6, Comment = "Quá giới hạn" });

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task ParentSendMessage_AndTeacherReply_SucceedWith200Ok()
    {
        var parentId = Guid.NewGuid();
        var teacherId = Guid.NewGuid();
        var studentId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = studentId, FullName = "Nguyễn An" } });
        parentMock.Setup(s => s.SendTeacherMessageAsync(parentId, It.IsAny<SendTeacherMessageDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentTeacherMessageDto
            {
                Id = Guid.NewGuid(),
                TeacherName = "GVCN 11A1",
                Message = "Nhờ cô xem giúp tình hình học tập của cháu."
            });
        parentMock.Setup(s => s.ReceiveTeacherReplyAsync(teacherId, It.IsAny<SendTeacherMessageDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentTeacherMessageDto
            {
                Id = Guid.NewGuid(),
                TeacherName = "GVCN 11A1",
                Message = "Cháu học rất tiến bộ trong tuần này."
            });

        using var client = CreateClient(parentMock: parentMock);

        using var sendReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent/messages",
            userId: parentId,
            role: "parent",
            body: new SendTeacherMessageDto
            {
                StudentId = studentId,
                TeacherId = "t1",
                Message = "Nhờ cô xem giúp tình hình học tập của cháu."
            });
        var sendResp = await client.SendAsync(sendReq);
        Assert.Equal(HttpStatusCode.OK, sendResp.StatusCode);

        using var replyReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent/messages/teacher-reply",
            userId: teacherId,
            role: "teacher",
            body: new SendTeacherMessageDto
            {
                StudentId = studentId,
                TeacherId = "t1",
                Message = "Cháu học rất tiến bộ trong tuần này."
            });
        var replyResp = await client.SendAsync(replyReq);
        Assert.Equal(HttpStatusCode.OK, replyResp.StatusCode);
    }

    [Fact]
    public async Task ParentCreateSupportRequest_AndAddReply_PreservesStatusAndReturnsResponse()
    {
        var parentId = Guid.NewGuid();
        var studentId = Guid.NewGuid();
        var ticketId = Guid.NewGuid();

        var parentMock = new Mock<IParentPortalService>();
        parentMock.Setup(s => s.GetLinkedChildrenAsync(parentId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LinkedChildDto> { new() { StudentId = studentId, FullName = "Nguyễn An" } });
        parentMock.Setup(s => s.CreateSupportRequestAsync(parentId, It.IsAny<CreateParentSupportRequestDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentSupportRequestDto
            {
                Id = ticketId,
                RequestCode = "SR-2026-001",
                Subject = "Kiến nghị đồng phục",
                Status = "open"
            });
        parentMock.Setup(s => s.AddSupportReplyAsync(parentId, ticketId, It.Is<CreateSupportReplyDto>(r => r.SenderRole == "parent"), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParentSupportRequestDto
            {
                Id = ticketId,
                RequestCode = "SR-2026-001",
                Subject = "Kiến nghị đồng phục",
                Status = "in_progress"
            });

        using var client = CreateClient(parentMock: parentMock);

        using var createReq = CreateRequest(
            HttpMethod.Post,
            "/api/parent/support-requests",
            userId: parentId,
            role: "parent",
            body: new CreateParentSupportRequestDto
            {
                StudentId = studentId,
                Subject = "Kiến nghị đồng phục",
                Description = "Đề nghị bổ sung cỡ áo phù hợp."
            });
        var createResp = await client.SendAsync(createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);

        // Parent tries spoofing SenderRole="school" -> controller must force "parent"
        using var replyReq = CreateRequest(
            HttpMethod.Post,
            $"/api/parent/support-requests/{ticketId}/replies",
            userId: parentId,
            role: "parent",
            body: new CreateSupportReplyDto { Content = "Bổ sung kích cỡ M", SenderRole = "school" });
        var replyResp = await client.SendAsync(replyReq);
        Assert.Equal(HttpStatusCode.OK, replyResp.StatusCode);
        parentMock.Verify(
            s => s.AddSupportReplyAsync(parentId, ticketId, It.Is<CreateSupportReplyDto>(r => r.SenderRole == "parent"), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task StudentSupportRequest_CreateAndReply_WorksForAuthenticatedStudent()
    {
        var studentUserId = Guid.NewGuid();
        var reqId = Guid.NewGuid();
        var studentMock = new Mock<IStudentPortalService>();
        studentMock.Setup(s => s.CreateSupportRequestAsync(studentUserId, It.IsAny<CreateSupportRequestDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new SupportRequestDto
            {
                Id = reqId,
                Subject = "Hỗ trợ tài khoản",
                Status = "Open"
            });
        studentMock.Setup(s => s.AddSupportRequestMessageAsync(studentUserId, reqId, It.IsAny<AddSupportRequestMessageInput>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new SupportRequestMessageDto
            {
                Id = Guid.NewGuid().ToString(),
                Message = "Em bổ sung ảnh chụp màn hình."
            });

        using var client = CreateClient(studentMock: studentMock);

        using var createReq = CreateRequest(
            HttpMethod.Post,
            "/api/student/support-requests",
            userId: studentUserId,
            role: "student",
            body: new CreateSupportRequestDto { Subject = "Hỗ trợ tài khoản", Description = "Không tải được bài tập" });
        var createResp = await client.SendAsync(createReq);
        Assert.Equal(HttpStatusCode.Created, createResp.StatusCode);

        using var msgReq = CreateRequest(
            HttpMethod.Post,
            $"/api/student/support-requests/{reqId}/messages",
            userId: studentUserId,
            role: "student",
            body: new AddSupportRequestMessageInput { Message = "Em bổ sung ảnh chụp màn hình." });
        var msgResp = await client.SendAsync(msgReq);
        Assert.Equal(HttpStatusCode.Created, msgResp.StatusCode);
    }

    private sealed class MsgSupportTestAuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        public const string SchemeName = "MsgSupportTestScheme";
        public const string RoleHeader = "X-Test-Role";
        public const string UserIdHeader = "X-Test-UserId";

        public MsgSupportTestAuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder)
            : base(options, logger, encoder)
        {
        }

        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            if (!Request.Headers.TryGetValue(RoleHeader, out var roleValues) ||
                string.IsNullOrWhiteSpace(roleValues.ToString()))
            {
                return Task.FromResult(AuthenticateResult.NoResult());
            }

            var userId = Request.Headers.TryGetValue(UserIdHeader, out var idValues) &&
                         !string.IsNullOrWhiteSpace(idValues.ToString())
                ? idValues.ToString()
                : Guid.NewGuid().ToString();

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim("sub", userId),
                new Claim(ClaimTypes.Role, roleValues.ToString())
            };

            var identity = new ClaimsIdentity(claims, SchemeName);
            var principal = new ClaimsPrincipal(identity);
            var ticket = new AuthenticationTicket(principal, SchemeName);
            return Task.FromResult(AuthenticateResult.Success(ticket));
        }
    }
}
