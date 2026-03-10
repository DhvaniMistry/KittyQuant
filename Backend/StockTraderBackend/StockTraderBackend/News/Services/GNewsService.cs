using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Net.Http;
using System.Text.Json;
using StockTraderBackend.Data;
using StockTraderBackend.News.DTOs;
using StockTraderBackend.News.Models;

namespace StockTraderBackend.News.Services;

public class GNewsService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly AppDbContext _db;

    public GNewsService(
        IConfiguration config,
        IHttpClientFactory factory,
        AppDbContext db)
    {
        _httpClient = factory.CreateClient();
        _apiKey = config["GNews:ApiKey"]!;
        _db = db;
    }

    public async Task<List<ArticleResponseDto>> SearchArticlesAsync(
        string q,
        string lang,
        string country,
        int page,
        int max,
        Guid userId)
    {
        var url =
            $"https://gnews.io/api/v4/search?q={Uri.EscapeDataString(q)}" +
            $"&lang={lang}&country={country}&page={page}&max={max}&apikey={_apiKey}";

        var response = await _httpClient.GetAsync(url);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();

        var gnews = JsonSerializer.Deserialize<GNewsResponse>(
            json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (gnews?.articles == null || gnews.articles.Count == 0)
            return new List<ArticleResponseDto>();

        return await SaveAndMapArticlesAsync(gnews.articles, userId);
    }

    public async Task<List<ArticleResponseDto>> GetHeadlinesAsync(
        string category,
        string lang,
        string country,
        int page,
        int max,
        Guid userId)
    {
        var url =
            $"https://gnews.io/api/v4/top-headlines?category={Uri.EscapeDataString(category)}" +
            $"&lang={lang}&country={country}&page={page}&max={max}&apikey={_apiKey}";

        var response = await _httpClient.GetAsync(url);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync();

        var gnews = JsonSerializer.Deserialize<GNewsResponse>(
            json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (gnews?.articles == null || gnews.articles.Count == 0)
            return new List<ArticleResponseDto>();

        return await SaveAndMapArticlesAsync(gnews.articles, userId);
    }

    private async Task<List<ArticleResponseDto>> SaveAndMapArticlesAsync(
        List<GNewsArticle> gnewsArticles,
        Guid userId)
    {
        var urls = gnewsArticles
            .Where(a => !string.IsNullOrWhiteSpace(a.url))
            .Select(a => a.url)
            .Distinct()
            .ToList();

        var existingArticles = await _db.Articles
            .Where(a => urls.Contains(a.Url))
            .ToListAsync();

        var existingByUrl = existingArticles.ToDictionary(a => a.Url, a => a);

        var newArticles = new List<Article>();

        foreach (var gnewsArticle in gnewsArticles)
        {
            if (string.IsNullOrWhiteSpace(gnewsArticle.url))
                continue;

            if (!existingByUrl.ContainsKey(gnewsArticle.url))
            {
                var article = new Article
                {
                    Id = Guid.NewGuid(),
                    Title = gnewsArticle.title,
                    Description = gnewsArticle.description,
                    Content = gnewsArticle.content,
                    Url = gnewsArticle.url,
                    Image = gnewsArticle.image,
                    PublishedAt = gnewsArticle.publishedAt,
                    SourceName = gnewsArticle.source?.name,
                    SourceUrl = gnewsArticle.source?.url,
                    CreatedAt = DateTime.UtcNow
                };

                newArticles.Add(article);
                existingByUrl[gnewsArticle.url] = article;
            }
        }

        if (newArticles.Count > 0)
        {
            _db.Articles.AddRange(newArticles);
            await _db.SaveChangesAsync();
        }

        var articleIds = existingByUrl.Values
            .Select(a => a.Id)
            .ToList();

        var favoriteArticleIds = await _db.FavoriteArticles
            .Where(f => f.UserId == userId && articleIds.Contains(f.ArticleId))
            .Select(f => f.ArticleId)
            .ToListAsync();

        var favoriteSet = favoriteArticleIds.ToHashSet();

        return gnewsArticles
            .Where(a => !string.IsNullOrWhiteSpace(a.url) && existingByUrl.ContainsKey(a.url))
            .Select(a =>
            {
                var article = existingByUrl[a.url];

                return new ArticleResponseDto
                {
                    Id = article.Id,
                    Title = article.Title,
                    Description = article.Description,
                    Content = article.Content,
                    Url = article.Url,
                    Image = article.Image,
                    PublishedAt = article.PublishedAt,
                    SourceName = article.SourceName,
                    SourceUrl = article.SourceUrl,
                    Favorited = favoriteSet.Contains(article.Id)
                };
            })
            .ToList();
    }
}