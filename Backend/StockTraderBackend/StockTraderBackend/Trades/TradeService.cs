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
    public PortfolioDTO handleTrade(Guid portfolioId, TradeRequest tradeRequest)
    {
        if (tradeRequest == null) 
            throw new ArgumentNullException();
        if (tradeRequest.tradeType == TradeType.BUY) 
            return handleBuy(portfolioId, tradeRequest);
        if (tradeRequest.tradeType == TradeType.SELL)
            return handleSell(portfolioId, tradeRequest);
        // if we get here its a problem. idk how to handle so we will figure out later
        throw new ArgumentNullException();
    }

    public PortfolioDTO handleBuy(Guid portfolioId, TradeRequest tradeRequest)
    {

        var price = stockAPIService.getPriceByTicker(tradeRequest.ticker);
        var priceOfTrade = tradeRequest.quantity * price;
        portfolioService.deductCash(portfolioId, priceOfTrade);
        // pass price instead of price per trade because the average for a new holding is just the purchase price
        portfolioService.upsertHolding(portfolioId, new Holding(
            portfolioId, tradeRequest.ticker, tradeRequest.quantity, price
            ));
        saveTrade(portfolioId, tradeRequest, price);
        return portfolioService.getPortfolioById(portfolioId);
    
    }

    public PortfolioDTO handleSell(Guid portfolioId, TradeRequest tradeRequest)
    {
        var price = stockAPIService.getPriceByTicker(tradeRequest.ticker);
        portfolioService.tryHandleSell(portfolioId, tradeRequest, price);
        saveTrade(portfolioId, tradeRequest, price);
        return portfolioService.getPortfolioById(portfolioId);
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