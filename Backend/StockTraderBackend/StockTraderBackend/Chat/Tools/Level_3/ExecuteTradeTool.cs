using System.Text.Json;
using StockTraderBackend.Chat.LLMTools;
using StockTraderBackend.Middleware;
using StockTraderBackend.Portfolios;
using StockTraderBackend.Trades;
using StockTraderBackend.Trades.DTOs;
using StockTraderBackend.Trades.Services;

namespace StockTraderBackend.Chat.Tools.Level_3;

public sealed class ExecuteTradeTool : ILlmTool
{
    private readonly IPortfolioService _portfolioService;
    private readonly ITradeService _tradeService;

    public ExecuteTradeTool(
        IPortfolioService portfolioService,
        ITradeService tradeService)
    {
        _portfolioService = portfolioService;
        _tradeService = tradeService;
    }

    public string Name => "execute_trade";

    public string Description =>
        "Executes a buy or sell trade using the current user's default portfolio. This tool modifies the portfolio. Only use this tool after the user explicitly confirms the exact action, quantity, and ticker using the required confirmation phrase from estimate_trade, such as 'confirm buy 5 AAPL' or 'confirm sell 2 HD'. Never use this tool for estimates or previews.";

    public object JsonSchema => new
    {
        type = "object",
        properties = new
        {
            action = new
            {
                type = "string",
                description = "The trade action. Must be BUY or SELL.",
                @enum = new[] { "BUY", "SELL" }
            },
            ticker = new
            {
                type = "string",
                description = "Ticker symbol, such as AAPL, MSFT, TSLA, or NVDA."
            },
            quantity = new
            {
                type = "number",
                description = "Number of shares to buy or sell. Fractional share quantities such as 0.5 are allowed."
            },
            confirmationText = new
            {
                type = "string",
                description = "The exact confirmation text from the user, such as 'confirm buy 5 AAPL'."
            }
        },
        required = new[] { "action", "ticker", "quantity", "confirmationText" },
        additionalProperties = false
    };

    public async Task<object> ExecuteAsync(
        Guid userId,
        JsonElement arguments,
        CancellationToken ct)
    {
        if (!arguments.TryGetProperty("action", out var actionElement))
        {
            return new { error = "action is required" };
        }

        var actionText = actionElement.GetString()?.Trim().ToUpperInvariant();

        if (!Enum.TryParse<TradeType>(actionText, ignoreCase: true, out var action))
        {
            return new { error = "action must be BUY or SELL" };
        }

        if (!arguments.TryGetProperty("ticker", out var tickerElement))
        {
            return new { error = "ticker is required" };
        }

        var ticker = tickerElement.GetString()?.Trim().ToUpperInvariant();

        if (string.IsNullOrWhiteSpace(ticker))
        {
            return new { error = "ticker is required" };
        }

        if (!arguments.TryGetProperty("quantity", out var quantityElement) ||
            !quantityElement.TryGetDecimal(out var quantity))
        {
            return new { error = "quantity is required and must be a number" };
        }

        if (quantity <= 0)
        {
            return new { error = "quantity must be greater than zero" };
        }

        if (!arguments.TryGetProperty("confirmationText", out var confirmationTextElement))
        {
            return new
            {
                error = "confirmationText is required",
                requiredConfirmation = TradeConfirmationHelper.BuildRequiredConfirmation(
                    action,
                    quantity,
                    ticker)
            };
        }

        var confirmationText = confirmationTextElement.GetString() ?? string.Empty;

        if (!TradeConfirmationHelper.Matches(
                confirmationText,
                action,
                quantity,
                ticker))
        {
            return new
            {
                error = "Trade execution requires explicit confirmation.",
                requiredConfirmation = TradeConfirmationHelper.BuildRequiredConfirmation(
                    action,
                    quantity,
                    ticker)
            };
        }

        try
        {
            var portfolio = await _portfolioService.getPortfolioEntityByUserId(
                userId,
                ct);

            if (portfolio == null)
            {
                return new
                {
                    error = "No portfolio found for the current user."
                };
            }

            var tradeRequest = new TradeRequest(
                portfolio.portfolioId,
                ticker,
                quantity,
                 action);

            var result = await _tradeService.handleTrade(
                portfolio.portfolioId,
                tradeRequest);

            return result;
        }
        catch (ApiException ex)
        {
            return new
            {
                error = ex.Message,
                statusCode = ex.StatusCode
            };
        }
        catch (Exception ex)
        {
            return new
            {
                error = "Failed to execute trade.",
                detail = ex.Message
            };
        }
    }
}