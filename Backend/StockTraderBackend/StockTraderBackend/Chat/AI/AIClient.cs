namespace StockTraderBackend.Chat.AI;

public class AIClient : IAIClient
{
    public Task<string> SendMessageAsync(List<ChatMessage> history, string newMessage)
    {
        return Task.FromResult("This is a fake AI response.");
    }
}