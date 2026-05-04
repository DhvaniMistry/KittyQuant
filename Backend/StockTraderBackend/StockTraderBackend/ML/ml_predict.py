#!/usr/bin/env python3
"""
StockTrader ML Price Prediction Script
=======================================
Placed at: Backend/StockTraderBackend/StockTraderBackend/ML/ml_predict.py

Reads a JSON array of daily OHLCV price bars from stdin, engineers technical
features, trains an XGBoost regressor (falls back to Random Forest if XGBoost
is not installed), and prints a single-line JSON prediction to stdout.

Input (stdin):
    [{"t": "2024-01-01", "o": 150.0, "h": 152.5, "l": 149.0, "c": 151.0, "v": 4200000}, ...]

Output (stdout):
    {
        "predicted_price": 152.34,
        "current_price": 151.00,
        "model": "xgboost",
        "training_bars": 480,
        "mae": 1.87,
        "mae_pct": 1.24,
        "confidence_low": 149.53,
        "confidence_high": 155.15
    }

Exit code 0 on success, 1 on error (error JSON written to stderr).

Requirements (pip install):
    xgboost scikit-learn pandas numpy
"""

import sys
import json
import warnings
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error

warnings.filterwarnings("ignore")

# ── optional XGBoost ──────────────────────────────────────────────────────────
try:
    import xgboost as xgb
    _HAS_XGB = True
except ImportError:
    _HAS_XGB = False


# ── feature engineering ───────────────────────────────────────────────────────

def _rsi(series: pd.Series, period: int = 14) -> pd.Series:
    """Wilder-smoothed Relative Strength Index."""
    delta = series.diff()
    gain = delta.clip(lower=0.0)
    loss = (-delta).clip(lower=0.0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / (avg_loss + 1e-10)
    return 100.0 - (100.0 / (1.0 + rs))


# Features produced by engineer_features() — must match exactly.
FEATURE_COLS: list[str] = [
    # Lagged closes
    "close_lag_1", "close_lag_2", "close_lag_3", "close_lag_5",
    "close_lag_10", "close_lag_20",
    # Lagged returns
    "return_lag_1", "return_lag_2", "return_lag_3", "return_lag_5",
    # Simple moving averages and distance-to-SMA
    "sma_5", "sma_10", "sma_20", "sma_50",
    "dist_sma_5", "dist_sma_10", "dist_sma_20",
    # Trend indicators
    "ema_12", "ema_26", "macd", "macd_signal", "macd_hist",
    # Volatility
    "hl_range", "volatility_5", "volatility_20",
    # Momentum oscillator
    "rsi_14",
    # Bollinger Band position
    "bb_pct",
    # Volume relative to its own moving average
    "volume_ratio",
]


def engineer_features(raw: list[dict]) -> pd.DataFrame:
    """
    Convert raw bar dicts to a DataFrame with all FEATURE_COLS and a 'target'
    column (next-day close).  Rows with NaN in any feature column are kept;
    callers must dropna before training.
    """
    df = pd.DataFrame(raw)

    # Normalise field names to lowercase single-letters
    rename = {}
    for col in df.columns:
        lc = col.lower()
        if lc in ("t", "o", "h", "l", "c", "v"):
            rename[col] = lc
    df = df.rename(columns=rename)

    df["date"] = pd.to_datetime(df["t"])
    df = df.sort_values("date").reset_index(drop=True)

    # Cast OHLCV to float
    for f in ("o", "h", "l", "c", "v"):
        df[f] = pd.to_numeric(df[f], errors="coerce")

    c = df["c"]
    h = df["h"]
    l = df["l"]
    v = df["v"]

    # ── Lag features ──
    for lag in (1, 2, 3, 5, 10, 20):
        df[f"close_lag_{lag}"] = c.shift(lag)
        df[f"return_lag_{lag}"] = c.pct_change(lag)

    # ── Moving averages ──
    for w in (5, 10, 20, 50):
        sma = c.rolling(w).mean()
        df[f"sma_{w}"] = sma
        df[f"dist_sma_{w}"] = c / (sma + 1e-10) - 1.0

    # ── EMA / MACD ──
    ema12 = c.ewm(span=12, adjust=False).mean()
    ema26 = c.ewm(span=26, adjust=False).mean()
    macd = ema12 - ema26
    signal = macd.ewm(span=9, adjust=False).mean()
    df["ema_12"] = ema12
    df["ema_26"] = ema26
    df["macd"] = macd
    df["macd_signal"] = signal
    df["macd_hist"] = macd - signal

    # ── Volatility ──
    daily_ret = c.pct_change()
    df["hl_range"] = (h - l) / (c + 1e-10)
    df["volatility_5"] = daily_ret.rolling(5).std()
    df["volatility_20"] = daily_ret.rolling(20).std()

    # ── RSI ──
    df["rsi_14"] = _rsi(c, 14)

    # ── Bollinger Bands ──
    bb_mid = c.rolling(20).mean()
    bb_std = c.rolling(20).std()
    bb_upper = bb_mid + 2.0 * bb_std
    bb_lower = bb_mid - 2.0 * bb_std
    df["bb_pct"] = (c - bb_lower) / (bb_upper - bb_lower + 1e-10)

    # ── Volume ──
    vol_ma = v.rolling(10).mean()
    df["volume_ratio"] = v / (vol_ma + 1e-10)

    # Target: next day's close
    df["target"] = c.shift(-1)

    return df


# ── model factory ─────────────────────────────────────────────────────────────

def _build_model():
    if _HAS_XGB:
        return (
            "xgboost",
            xgb.XGBRegressor(
                n_estimators=400,
                max_depth=5,
                learning_rate=0.04,
                subsample=0.8,
                colsample_bytree=0.8,
                min_child_weight=3,
                gamma=0.1,
                reg_alpha=0.05,
                reg_lambda=1.0,
                random_state=42,
                verbosity=0,
                tree_method="hist",
            ),
        )
    return (
        "random_forest",
        RandomForestRegressor(
            n_estimators=400,
            max_depth=12,
            min_samples_leaf=3,
            max_features=0.6,
            random_state=42,
            n_jobs=-1,
        ),
    )


# ── main prediction function ──────────────────────────────────────────────────

_MIN_TRAINING_ROWS = 60   # after feature engineering; skip otherwise
_VALIDATION_FRAC  = 0.15  # last N% used only for MAE reporting


def predict(bars: list[dict]) -> dict:
    if len(bars) < _MIN_TRAINING_ROWS + 20:
        raise ValueError(
            f"Need at least {_MIN_TRAINING_ROWS + 20} bars; got {len(bars)}. "
            "Fetch more history and retry."
        )

    df = engineer_features(bars)

    # Rows that have all features populated (excludes warm-up period at top
    # and the last row whose target is NaN because it's the prediction target)
    train_mask = df[FEATURE_COLS].notna().all(axis=1) & df["target"].notna()
    train_df = df[train_mask].copy()

    if len(train_df) < _MIN_TRAINING_ROWS:
        raise ValueError(
            f"Only {len(train_df)} complete rows after feature engineering "
            f"(need {_MIN_TRAINING_ROWS})."
        )

    X_all = train_df[FEATURE_COLS].values
    y_all = train_df["target"].values

    # Time-series validation split (walk-forward: earlier data trains, later validates)
    split = max(int(len(X_all) * (1.0 - _VALIDATION_FRAC)), _MIN_TRAINING_ROWS)
    X_tr, X_val = X_all[:split], X_all[split:]
    y_tr, y_val = y_all[:split], y_all[split:]

    model_name, model = _build_model()

    # Evaluate on validation window
    model.fit(X_tr, y_tr)
    val_preds = model.predict(X_val)
    mae = float(mean_absolute_error(y_val, val_preds))
    mae_pct = float(mae / (float(np.mean(np.abs(y_val))) + 1e-10) * 100.0)

    # Retrain on ALL training data for the final prediction
    model.fit(X_all, y_all)

    # Prediction target: the very last row (today; target is NaN — no future yet)
    last_row = df.iloc[-1]
    last_feats = last_row[FEATURE_COLS].values

    # If the last row has missing features (insufficient history), walk back one
    if np.any(np.isnan(last_feats)):
        last_feats = df.iloc[-2][FEATURE_COLS].values

    predicted_price = float(model.predict(last_feats.reshape(1, -1))[0])
    current_price   = float(df.iloc[-1]["c"])

    # Confidence interval: ±(1.5 × MAE) — simple but honest
    ci_half = mae * 1.5

    return {
        "predicted_price": round(predicted_price, 4),
        "current_price":   round(current_price, 4),
        "model":           model_name,
        "training_bars":   int(len(train_df)),
        "mae":             round(mae, 4),
        "mae_pct":         round(mae_pct, 4),
        "confidence_low":  round(predicted_price - ci_half, 4),
        "confidence_high": round(predicted_price + ci_half, 4),
    }


# ── entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    try:
        raw_input = sys.stdin.read().strip()
        if not raw_input:
            raise ValueError("No input received on stdin.")
        bars = json.loads(raw_input)
        if not isinstance(bars, list) or len(bars) == 0:
            raise ValueError("Input must be a non-empty JSON array of price bar objects.")
        result = predict(bars)
        print(json.dumps(result))
    except Exception as exc:
        sys.stderr.write(json.dumps({"error": str(exc)}) + "\n")
        sys.exit(1)