using StockTraderBackend.ML.DTOs;

namespace StockTraderBackend.ML.Services
{
    public interface IMLPredictionService
    {
        /// <summary>
        /// Returns a next-day close price prediction for the given ticker
        /// by running the Python ML script against the symbol's price history.
        /// </summary>
        /// <param name="ticker">Stock ticker (e.g. "AAPL").</param>
        /// <param name="ct">Cancellation token.</param>
        /// <exception cref="Middleware.ApiException">
        /// Thrown with HTTP 400 / 404 / 500 for known failure modes.
        /// </exception>
        Task<MLPredictionResponse> PredictAsync(string ticker, CancellationToken ct = default);
    }
}