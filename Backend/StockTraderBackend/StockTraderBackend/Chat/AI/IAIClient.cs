namespace StockTraderBackend.Chat.AI;

public interface IAIClient
{
    Task<string> SendMessageAsync(List<ChatMessage> history, string newMessage);
}