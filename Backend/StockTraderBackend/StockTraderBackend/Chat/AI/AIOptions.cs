namespace StockTraderBackend.Chat.AI;

public class AIOptions
{
    public const string SectionName = "AI";

    public string Provider { get; set; } = "OpenAI";
    public string ApiKey { get; set; } = string.Empty;
    public string Model { get; set; } = "gpt-4.1-mini";
    public int MaxHistoryMessages { get; set; } = 20;

    public string SystemPrompt { get; set; } =
        "You are a helpful assistant inside a stock trading application. " +
        "Be concise, accurate, and practical. " +
        "Do not invent account data, prices, holdings, or actions the user has not provided. " +
        "If the user asks for financial guidance, clearly avoid pretending to be a licensed financial advisor.";
}
