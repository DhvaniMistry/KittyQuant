using Microsoft.Extensions.Options;
using OpenAI.Chat;

namespace StockTraderBackend.Chat.AI;

public class AIClient : IAIClient
{
    private readonly ChatClient _client;
    private readonly AIOptions _options;
    private readonly ILogger<AIClient> _logger;

    public AIClient(IOptions<AIOptions> options, ILogger<AIClient> logger)
    {
        _options = options.Value;
        _logger = logger;

        if (string.IsNullOrWhiteSpace(_options.ApiKey))
            throw new InvalidOperationException("AI ApiKey missing");

        _client = new ChatClient(
            model: _options.Model,
            apiKey: _options.ApiKey
        );
    }

    public async Task<string> SendMessageAsync(
        List<ChatMessage> history,
        string newMessage)
    {
        try
        {
            var messages = new List<OpenAI.Chat.ChatMessage>();

            messages.Add(
                OpenAI.Chat.ChatMessage.CreateSystemMessage(
                    _options.SystemPrompt
                )
            );

            var trimmedHistory = history
                .OrderBy(m => m.Timestamp)
                .TakeLast(_options.MaxHistoryMessages);

            foreach (var msg in trimmedHistory)
            {
                if (msg.Role == "user")
                {
                    messages.Add(
                        OpenAI.Chat.ChatMessage.CreateUserMessage(msg.Message)
                    );
                }
                else if (msg.Role == "assistant")
                {
                    messages.Add(
                        OpenAI.Chat.ChatMessage.CreateAssistantMessage(msg.Message)
                    );
                }
            }

            messages.Add(
                OpenAI.Chat.ChatMessage.CreateUserMessage(newMessage)
            );

            var completion =
                await _client.CompleteChatAsync(messages);

            return completion.Value.Content.ToString().Trim();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AI error");

            return "Sorry, I couldn't generate a response.";
        }
    }
}