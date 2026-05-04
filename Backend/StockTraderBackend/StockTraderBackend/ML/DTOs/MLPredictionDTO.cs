namespace StockTraderBackend.ML.DTOs  
{
    /// <summary>
    /// Response returned by the ML prediction endpoint.
    /// </summary>
    public class MLPredictionResponse
    {
        /// <summary>Ticker symbol that was predicted.</summary>
        public string Ticker { get; init; } = null!;

        /// <summary>Most recent closing price used as the prediction baseline.</summary>
        public decimal CurrentPrice { get; init; }

        /// <summary>Model's next-day close price prediction.</summary>
        public decimal PredictedPrice { get; init; }

        /// <summary>Lower bound of the 90 % confidence interval (±1.5 × MAE).</summary>
        public decimal ConfidenceLow { get; init; }

        /// <summary>Upper bound of the 90 % confidence interval (±1.5 × MAE).</summary>
        public decimal ConfidenceHigh { get; init; }

        /// <summary>Mean absolute error of the model on its hold-out validation window.</summary>
        public decimal Mae { get; init; }

        /// <summary>MAE expressed as a percentage of the average validation close price.</summary>
        public decimal MaePct { get; init; }

        /// <summary>Number of daily bars used to train the model.</summary>
        public int TrainingBars { get; init; }

        /// <summary>"xgboost" or "random_forest".</summary>
        public string Model { get; init; } = null!;

        /// <summary>UTC timestamp of when the prediction was generated.</summary>
        public DateTime GeneratedAt { get; init; } = DateTime.UtcNow;
    }
}