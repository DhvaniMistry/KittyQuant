using Microsoft.Extensions.Logging.Abstractions;
using StockTraderBackend.Holdings;
using StockTraderBackend.Portfolios;
using StockTraderBackend.StockAPI;
using StockTraderBackend.Trades.DTO;
using StockTraderBackend.Users;

namespace StockTraderBackend.Trades;

public class TradeService (TradeRepository tradeRepository, PortfolioService portfolioService, StockAPIService stockAPIService)
{

    // One entry point for all trade requests, just a wrapper to split into more specific behavior
    public async Task<PortfolioDTO> handleTrade(Guid portfolioId, TradeRequest tradeRequest)
    {
        var ticker = tradeRequest.ticker?.Trim().ToUpperInvariant();
        if (tradeRequest == null) 
            throw new ArgumentNullException();
        if (string.IsNullOrWhiteSpace(ticker))
            throw new ArgumentException("Ticker is required.", nameof(tradeRequest));
        if (tradeRequest.quantity <= 0)
            throw new ArgumentException("Quantity must be > 0.", nameof(tradeRequest));
        if (tradeRequest.tradeType == TradeType.BUY) 
            return await handleBuy(portfolioId, tradeRequest);
        if (tradeRequest.tradeType == TradeType.SELL)
            return await handleSell(portfolioId, tradeRequest);
        // if we get here its a problem. idk how to handle so we will figure out later
        throw new ArgumentNullException();
    }

    public async Task<PortfolioDTO> handleBuy(Guid portfolioId, TradeRequest tradeRequest, CancellationToken ct = default)
    {
        var ticker = tradeRequest.ticker?.Trim().ToUpperInvariant();

        decimal price = await stockAPIService.getPriceByTickerAsync(ticker, ct)
            ?? throw new ArgumentException("Price cannot be null. Make sure your ticker is correct.");

        decimal priceOfTrade = tradeRequest.quantity * price;

        portfolioService.deductCash(portfolioId, priceOfTrade);

        portfolioService.upsertHolding(
            portfolioId,
            new Holding(portfolioId, ticker, tradeRequest.quantity, price)
        );

        saveTrade(portfolioId, tradeRequest, price);
        return await portfolioService.getPortfolioById(portfolioId);
    }

    public async Task<PortfolioDTO> handleSell(Guid portfolioId, TradeRequest tradeRequest, CancellationToken ct = default)
    {
        var ticker = tradeRequest.ticker?.Trim().ToUpperInvariant();

        decimal price = await stockAPIService.getPriceByTickerAsync(ticker, ct)
            ?? throw new ArgumentException("Price cannot be null. Make sure your ticker is correct.");

        portfolioService.tryHandleSell(portfolioId, tradeRequest, price);
        saveTrade(portfolioId, tradeRequest, price);

        return await portfolioService.getPortfolioById(portfolioId);
    }

    public void saveTrade(Guid portfolioId, TradeRequest tradeRequest, decimal sharePrice)
    {
        Trade trade = new Trade(
            portfolioId, tradeRequest.ticker, tradeRequest.tradeType,
            tradeRequest.quantity, sharePrice, tradeRequest.quantity * sharePrice
        );
        tradeRepository.addTrade(trade);
    }
}