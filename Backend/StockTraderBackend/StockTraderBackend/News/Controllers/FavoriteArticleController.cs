using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.News.Services;
using StockTraderBackend.News.DTOs;

namespace StockTraderBackend.News.Controllers;

[ApiController]
[Route("api/articles/favorites")]
[Produces("application/json")]
public class FavoriteArticleController : ControllerBase
{
    private readonly FavoriteArticleService _favoriteService;

    public FavoriteArticleController(FavoriteArticleService favoriteService)
    {
        _favoriteService = favoriteService;
    }

    [HttpPost("{articleId:guid}")]
    public async Task<IActionResult> Favorite(
        [FromRoute] Guid articleId,
        [FromQuery] Guid userId)
    {
        await _favoriteService.FavoriteArticleAsync(userId, articleId);
        return Ok();
    }

    [HttpGet]
    public async Task<ActionResult<List<ArticleResponseDto>>> GetFavorites([FromQuery] Guid userId)
    {
        var favorites = await _favoriteService.GetFavoritesAsync(userId);
        return Ok(favorites);
    }

    [HttpDelete("{articleId:guid}")]
    public async Task<IActionResult> DeleteFavorite(
        [FromRoute] Guid articleId,
        [FromQuery] Guid userId)
    {
        await _favoriteService.RemoveFavoriteAsync(userId, articleId);
        return Ok();
    }
}