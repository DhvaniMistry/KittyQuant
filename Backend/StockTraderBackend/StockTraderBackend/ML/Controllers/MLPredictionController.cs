using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.ML;
using StockTraderBackend.ML.DTOs;      
using StockTraderBackend.ML.Services;

namespace StockTraderBackend.ML.Controllers
{
    /// <summary>
    /// Machine-learning price prediction endpoints.
    /// </summary>
    /// <remarks>
    /// Uses a trained XGBoost (or Random Forest) model to predict the next
    /// trading day's closing price for a given stock symbol.
    ///
    /// The model is trained on the fly using up to 2 years of daily OHLCV data
    /// stored in the local database.  No external API calls are made at
    /// prediction time.
    ///
    /// Supported operations:
    /// - Predict the next-day close price for a ticker
    /// </remarks>
    [ApiController]
    [Route("api/ml")]
    [Produces("application/json")]
    public class MLPredictionController : ControllerBase
    {
        private readonly IMLPredictionService _service;

        /// <summary>
        /// Initialises a new instance of <see cref="MLPredictionController"/>.
        /// </summary>
        public MLPredictionController(IMLPredictionService service)
        {
            _service = service;
        }

        /// <summary>
        /// Predict the next trading day's closing price for a stock.
        /// </summary>
        /// <remarks>
        /// Trains an XGBoost regression model on the ticker's historical daily
        /// closing prices and returns a point prediction together with a
        /// confidence interval and validation MAE.
        ///
        /// The prediction is generated on demand (not cached) and may take a
        /// few seconds for tickers with 2 years of history.
        ///
        /// The model uses the following feature groups:
        /// - Lagged closing prices (1, 2, 3, 5, 10, 20 days)
        /// - Simple and exponential moving averages (5, 10, 20, 50 day)
        /// - MACD and signal line
        /// - RSI (14-period)
        /// - Bollinger Band %B position
        /// - Rolling volatility (5- and 20-day standard deviation of returns)
        /// - Volume relative to its 10-day moving average
        ///
        /// Note: This is an educational tool.  ML price predictions carry
        /// significant uncertainty and should not be used as financial advice.
        /// </remarks>
        /// <param name="ticker">Stock ticker symbol (e.g. "AAPL").</param>
        /// <param name="ct">Cancellation token.</param>
        /// <returns>Prediction details including confidence interval and model metadata.</returns>
        /// <response code="200">Prediction generated successfully.</response>
        /// <response code="400">Ticker is missing or invalid.</response>
        /// <response code="404">Ticker not found in the database.</response>
        /// <response code="422">
        /// Insufficient price history to train the model
        /// (fewer than 80 daily bars available).
        /// </response>
        /// <response code="500">
        /// Python ML script not found, failed to execute, or returned an error.
        /// </response>
        [HttpGet("predict/{ticker}", Name = "PredictStockPrice")]
        [ProducesResponseType(typeof(MLPredictionResponse), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> Predict(
            [FromRoute] string ticker,
            CancellationToken ct = default)
        {
            var result = await _service.PredictAsync(ticker, ct);
            return Ok(result);
        }
    }
}