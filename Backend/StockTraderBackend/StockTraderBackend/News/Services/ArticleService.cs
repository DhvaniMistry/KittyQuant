using Microsoft.EntityFrameworkCore;
using StockTraderBackend.News.DTOs;
using StockTraderBackend.News.Models;
using StockTraderBackend.Data;

namespace StockTraderBackend.News.Services;

public class ArticleService
{
    private readonly AppDbContext _db;

    public ArticleService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<Article> GetOrCreateArticleAsync(Guid articleId)
    {
        var article = await _db.Articles.FindAsync(articleId);
        if(article == null)
            throw new Exception("Article not found");
        return article;
    }
}
