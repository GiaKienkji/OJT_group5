namespace SOMS.Domain.Entities;

public class StudentAiMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ConversationId { get; set; }
    public string Sender { get; set; } = "user"; // "user" | "ai"
    public string Content { get; set; } = string.Empty;
    public string? ActionLink { get; set; }
    public string? ActionText { get; set; }
    public string? SuggestedQuestionsJson { get; set; }
    public string? Source { get; set; } // "gemini" | "fallback"
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public StudentAiConversation? Conversation { get; set; }
}
