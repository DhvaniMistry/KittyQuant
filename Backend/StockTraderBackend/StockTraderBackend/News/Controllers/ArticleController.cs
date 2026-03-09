using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.News.DTOs;
using StockTraderBackend.News.Services;

namespace StockTraderBackend.News.Controllers;

[ApiController]
[Route("api/articles")]
public class ArticlesController : ControllerBase
{
    private readonly GNewsService _gNewsService;
    private readonly FavoriteArticleService _favoriteArticleService;

    public ArticlesController(
        GNewsService gNewsService,
        FavoriteArticleService favoriteArticleService)
    {
        _gNewsService = gNewsService;
        _favoriteArticleService = favoriteArticleService;
    }

    [HttpGet("search")]
    public async Task<ActionResult<List<ArticleResponseDto>>> Search(
        [FromQuery] string q,
        [FromQuery] Guid userId,
        [FromQuery] string lang = "en",
        [FromQuery] string country = "us",
        [FromQuery] int page = 1,
        [FromQuery] int max = 10)
    {
        if (string.IsNullOrWhiteSpace(q))
            return BadRequest("Query 'q' is required.");

        var articles = await _gNewsService.SearchArticlesAsync(q, lang, country, page, max, userId);
        return Ok(articles);
    }

    [HttpGet("headlines")]
    public async Task<ActionResult<List<ArticleResponseDto>>> Headlines(
        [FromQuery] Guid userId,
        [FromQuery] string category = "business",
        [FromQuery] string lang = "en",
        [FromQuery] string country = "us",
        [FromQuery] int page = 1,
        [FromQuery] int max = 10)
    {
        var articles = await _gNewsService.GetHeadlinesAsync(category, lang, country, page, max, userId);
        return Ok(articles);
    }

    [HttpPost("favorites/{articleId:guid}")]
    public async Task<ActionResult> FavoriteArticle(Guid articleId, [FromQuery] Guid userId)
    {
        var success = await _favoriteArticleService.FavoriteArticleAsync(userId, articleId);

        if (!success)
            return NotFound("Article not found or already favorited.");

        return Ok();
    }

    [HttpGet("favorites")]
    public async Task<ActionResult<List<ArticleResponseDto>>> GetFavorites([FromQuery] Guid userId)
    {
        var favorites = await _favoriteArticleService.GetFavoritesAsync(userId);
        return Ok(favorites);
    }

    [HttpDelete("favorites/{articleId:guid}")]
    public async Task<ActionResult> UnfavoriteArticle(Guid articleId, [FromQuery] Guid userId)
    {
        var removed = await _favoriteArticleService.RemoveFavoriteAsync(userId, articleId);

        if (!removed)
            return NotFound("Favorite not found.");

        return NoContent();
    }
}