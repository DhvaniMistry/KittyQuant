namespace StockTraderBackend.Purchase;

public class Purchase
{

    public Purchase(Guid portfolioId, string ticker, double shares, double purchasePrice, DateTime purchaseDate)
    {
        this.portfolioId = portfolioId;
        this.ticker = ticker;
        this.shares = shares;
        this.purchasePrice = purchasePrice;
        this.purchaseDate = purchaseDate;
    }

    public Guid portfolioId { get; set; }

    public Guid purchaseId { get; set; } = Guid.NewGuid();
    public string ticker { get; set; }
    public double shares { get; set; }
    public double purchasePrice { get; set; }
    public DateTime purchaseDate { get; set; }
}