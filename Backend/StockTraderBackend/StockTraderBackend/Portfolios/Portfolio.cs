using System.Transactions;
using StockTraderBackend.Users;

namespace StockTraderBackend.Portfolio;

public class Portfolio
{
    public Guid portfolioId { get; set; }
    public Guid userId { get; set; }
    public User User { get; set; } = null!;
    public ICollection<Purchase.Purchase> Purchases { get; set; } = new List<Purchase.Purchase>();
}