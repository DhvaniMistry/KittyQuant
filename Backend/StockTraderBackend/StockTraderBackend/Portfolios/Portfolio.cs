using StockTraderBackend.Holdings;
using StockTraderBackend.Users;
using StockTraderBackend.Trades;

namespace StockTraderBackend.Portfolios;

public class Portfolio
{
    public Guid portfolioId { get; set; }
    public Guid userId { get; set; }
    public User user { get; set; } = null!;

    public string name { get; set; }
    
    public decimal cashBalance { get; set; }
    
    public DateTime createdAt { get; set; }
    
    public ICollection<Trade> trades { get; set; } = new List<Trade>();
    
    public ICollection<Holding> holdings { get; set; } = new List<Holding>();

    public Portfolio(User user, string? name = null)
    {
        this.portfolioId = Guid.NewGuid();
        this.user = user;
        this.userId = user.userId;
        this.cashBalance = 1000000;
        createdAt = DateTime.UtcNow;
        if (name != null)
            this.name = name;
        else
            this.name = "Default";

    }
    
    
}