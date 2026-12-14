
// ==========================================
// SPL TRADEX PRO
// ADVANCED FINANCIAL CHART ENGINE
// VERSION 1.0
// ==========================================

// ==========================================
// 01. CHART CONFIGURATION
// ==========================================

export const CHART_CONFIG = Object.freeze({
  defaultType: "candlestick",
  defaultTimeframe: "1h",
  maximumCandles: 20000,
  maximumIndicatorPeriod: 1000,

  smaPeriod: 20,
  emaPeriod: 20,
  rsiPeriod: 14,
  atrPeriod: 14,

  macdFastPeriod: 12,
  macdSlowPeriod: 26,
  macdSignalPeriod: 9,

  bollingerPeriod: 20,
  bollingerDeviation: 2,
});

export const SUPPORTED_CHART_TYPES =
  Object.freeze([
    "candlestick",
    "line",
    "area",
    "bar",
  ]);

export const TIMEFRAME_SECONDS =
  Object.freeze({
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "30m": 1800,
    "1h": 3600,
    "4h": 14400,
    "1d": 86400,
    "1w": 604800,
  });

export const CHART_INDICATORS =
  Object.freeze([
    { id: "sma", label: "Simple Moving Average", overlay: true },
    { id: "ema", label: "Exponential Moving Average", overlay: true },
    { id: "rsi", label: "Relative Strength Index", overlay: false },
    { id: "macd", label: "MACD", overlay: false },
    { id: "bollinger", label: "Bollinger Bands", overlay: true },
    { id: "atr", label: "Average True Range", overlay: false },
    { id: "volume", label: "Volume", overlay: false },
  ]);

// ==========================================
// 02. NUMERIC VALIDATION
// ==========================================

function toNumber(value) {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  if (
    typeof value === "string" &&
    !value.trim()
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function normalizePeriod(
  period,
  fallback = 14
) {
  const value = toNumber(period);

  if (value === null) return fallback;

  return Math.min(
    CHART_CONFIG.maximumIndicatorPeriod,
    Math.max(1, Math.floor(value))
  );
}

function normalizeValues(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  return values.map(toNumber);
}

// ==========================================
// 03. TIMESTAMP NORMALIZATION
// Lightweight Charts uses Unix seconds.
// ==========================================

export function normalizeTimestamp(value) {
  if (
    typeof value === "string" &&
    value.trim() &&
    !Number.isFinite(Number(value))
  ) {
    const parsed = Date.parse(value);

    return Number.isFinite(parsed)
      ? Math.floor(parsed / 1000)
      : null;
  }

  const number = toNumber(value);

  if (number === null || number < 0) {
    return null;
  }

  return Math.floor(
    number >= 100000000000
      ? number / 1000
      : number
  );
}

// ==========================================
// 04. OHLC VALIDATION
// ==========================================

export function normalizeCandle(
  candle,
  {
    allowSampleIndex = false,
    sampleStart = 946684800,
    sampleInterval = 3600,
  } = {}
) {
  if (
    !candle ||
    typeof candle !== "object"
  ) {
    return null;
  }

  const open = toNumber(candle.open);
  const high = toNumber(candle.high);
  const low = toNumber(candle.low);
  const close = toNumber(candle.close);

  if (
    [open, high, low, close].some(
      (value) =>
        value === null || value <= 0
    )
  ) {
    return null;
  }

  if (
    high < Math.max(open, close) ||
    low > Math.min(open, close) ||
    high < low
  ) {
    return null;
  }

  let time = normalizeTimestamp(
    candle.time ?? candle.timestamp
  );

  const synthetic =
    candle.synthetic === true;

  const index = toNumber(candle.index);

  // Sample candles have no actual timestamps.
  // Assign a clearly artificial historical axis.

  if (
    time === null &&
    synthetic &&
    allowSampleIndex &&
    Number.isInteger(index) &&
    index >= 0
  ) {
    time = normalizeTimestamp(
      sampleStart + index * sampleInterval
    );
  }

  if (time === null) return null;

  const rawVolume = toNumber(
    candle.volume
  );

  const volume =
    rawVolume !== null &&
    rawVolume >= 0
      ? rawVolume
      : null;

  return {
    time,
    open,
    high,
    low,
    close,
    volume,
    synthetic,
  };
}

// ==========================================
// 05. COMPLETE CANDLE NORMALIZATION
// Sort and remove duplicate timestamps.
// ==========================================

export function normalizeCandles(
  candles,
  options = {}
) {
  if (!Array.isArray(candles)) {
    return [];
  }

  const map = new Map();

  for (const candle of candles) {
    const normalized =
      normalizeCandle(candle, options);

    if (normalized) {
      map.set(
        normalized.time,
        normalized
      );
    }
  }

  return [...map.values()]
    .sort((a, b) => a.time - b.time)
    .slice(-CHART_CONFIG.maximumCandles);
}

// ==========================================
// 06. DATA QUALITY REPORT
// ==========================================

export function validateChartData(
  candles,
  options = {}
) {
  if (!Array.isArray(candles)) {
    return {
      valid: false,
      total: 0,
      accepted: 0,
      rejected: 0,
      duplicates: 0,
      candles: [],
    };
  }

  const validRows = candles
    .map((item) =>
      normalizeCandle(item, options)
    )
    .filter(Boolean);

  const uniqueCount = new Set(
    validRows.map((item) => item.time)
  ).size;

  const normalized =
    normalizeCandles(candles, options);

  return {
    valid: normalized.length > 0,

    total: candles.length,

    accepted: normalized.length,

    rejected:
      candles.length - validRows.length,

    duplicates:
      validRows.length - uniqueCount,

    truncated:
      uniqueCount - normalized.length,

    synthetic: normalized.some(
      (item) => item.synthetic
    ),

    candles: normalized,
  };
}

// ==========================================
// 07. CLOSE PRICE EXTRACTION
// ==========================================

export function getClosePrices(candles) {
  if (!Array.isArray(candles)) {
    return [];
  }

  return candles.map(
    (candle) => toNumber(candle.close)
  );
}

// ==========================================
// 08. SIMPLE MOVING AVERAGE
// SMA = Sum of N prices / N
// ==========================================

export function calculateSMA(
  values,
  period = CHART_CONFIG.smaPeriod
) {
  const data = normalizeValues(values);
  const length = normalizePeriod(period, 20);

  const result =
    Array(data.length).fill(null);

  let sum = 0;
  let validCount = 0;

  for (let i = 0; i < data.length; i++) {
    if (data[i] !== null) {
      sum += data[i];
      validCount++;
    }

    if (i >= length) {
      const removed = data[i - length];

      if (removed !== null) {
        sum -= removed;
        validCount--;
      }
    }

    if (
      i >= length - 1 &&
      validCount === length
    ) {
      result[i] = sum / length;
    }
  }

  return result;
}

// ==========================================
// 09. EXPONENTIAL MOVING AVERAGE
// Seeded using SMA.
// ==========================================

export function calculateEMA(
  values,
  period = CHART_CONFIG.emaPeriod
) {
  const data = normalizeValues(values);
  const length = normalizePeriod(period, 20);

  const result =
    Array(data.length).fill(null);

  const multiplier = 2 / (length + 1);

  let previous = null;
  let seedSum = 0;
  let seedCount = 0;

  for (let i = 0; i < data.length; i++) {
    const value = data[i];

    if (value === null) {
      previous = null;
      seedSum = 0;
      seedCount = 0;
      continue;
    }

    if (previous === null) {
      seedSum += value;
      seedCount++;

      if (seedCount === length) {
        previous = seedSum / length;
        result[i] = previous;
      }

      continue;
    }

    previous =
      value * multiplier +
      previous * (1 - multiplier);

    result[i] = previous;
  }

  return result;
}

// ==========================================
// 10. RELATIVE STRENGTH INDEX
// Wilder's smoothing method.
// ==========================================

export function calculateRSI(
  values,
  period = CHART_CONFIG.rsiPeriod
) {
  const data = normalizeValues(values);
  const length = normalizePeriod(period, 14);

  const result =
    Array(data.length).fill(null);

  let gainSum = 0;
  let lossSum = 0;
  let count = 0;

  let averageGain = null;
  let averageLoss = null;

  function getRSI(gain, loss) {
    if (gain === 0 && loss === 0) {
      return 50;
    }

    if (loss === 0) return 100;
    if (gain === 0) return 0;

    return 100 - 100 / (1 + gain / loss);
  }

  for (let i = 1; i < data.length; i++) {
    if (
      data[i] === null ||
      data[i - 1] === null
    ) {
      gainSum = 0;
      lossSum = 0;
      count = 0;
      averageGain = null;
      averageLoss = null;
      continue;
    }

    const difference =
      data[i] - data[i - 1];

    const gain = Math.max(difference, 0);
    const loss = Math.max(-difference, 0);

    if (averageGain === null) {
      gainSum += gain;
      lossSum += loss;
      count++;

      if (count < length) continue;

      averageGain = gainSum / length;
      averageLoss = lossSum / length;
    } else {
      averageGain =
        (
          averageGain * (length - 1) +
          gain
        ) / length;

      averageLoss =
        (
          averageLoss * (length - 1) +
          loss
        ) / length;
    }

    result[i] = getRSI(
      averageGain,
      averageLoss
    );
  }

  return result;
}

// ==========================================
// 11. MACD INDICATOR
// Moving Average Convergence Divergence.
// ==========================================

export function calculateMACD(
  values,
  {
    fastPeriod = 12,
    slowPeriod = 26,
    signalPeriod = 9,
  } = {}
) {
  const data = normalizeValues(values);

  const fastLength =
    normalizePeriod(fastPeriod, 12);

  const slowLength =
    normalizePeriod(slowPeriod, 26);

  const signalLength =
    normalizePeriod(signalPeriod, 9);

  if (fastLength >= slowLength) {
    throw new RangeError(
      "MACD fast period must be smaller than slow period."
    );
  }

  const fast = calculateEMA(
    data,
    fastLength
  );

  const slow = calculateEMA(
    data,
    slowLength
  );

  const macd = data.map((_, index) => {
    if (
      fast[index] === null ||
      slow[index] === null
    ) {
      return null;
    }

    return fast[index] - slow[index];
  });

  const signal = calculateEMA(
    macd,
    signalLength
  );

  const histogram = macd.map(
    (value, index) => {
      if (
        value === null ||
        signal[index] === null
      ) {
        return null;
      }

      return value - signal[index];
    }
  );

  return {
    macd,
    signal,
    histogram,
  };
}

// ==========================================
// 12. BOLLINGER BANDS
// SMA +/- standard deviation multiplier.
// ==========================================

export function calculateBollingerBands(
  values,
  period = 20,
  deviation = 2
) {
  const data = normalizeValues(values);

  const length =
    normalizePeriod(period, 20);

  const multiplier =
    Math.min(
      10,
      Math.max(
        0.1,
        toNumber(deviation) ?? 2
      )
    );

  const middle = calculateSMA(
    data,
    length
  );

  const upper =
    Array(data.length).fill(null);

  const lower =
    Array(data.length).fill(null);

  const bandwidth =
    Array(data.length).fill(null);

  for (
    let i = length - 1;
    i < data.length;
    i++
  ) {
    if (middle[i] === null) continue;

    const window = data.slice(
      i - length + 1,
      i + 1
    );

    const variance =
      window.reduce(
        (sum, value) =>
          sum +
          (value - middle[i]) ** 2,
        0
      ) / length;

    const standardDeviation =
      Math.sqrt(variance);

    upper[i] =
      middle[i] +
      multiplier * standardDeviation;

    lower[i] =
      middle[i] -
      multiplier * standardDeviation;

    bandwidth[i] =
      middle[i] !== 0
        ? (
            (upper[i] - lower[i]) /
            middle[i]
          ) * 100
        : null;
  }

  return {
    upper,
    middle,
    lower,
    bandwidth,
  };
}

// ==========================================
// 13. TRUE RANGE
// ==========================================

export function calculateTrueRange(
  candles
) {
  if (!Array.isArray(candles)) {
    return [];
  }

  return candles.map((candle, index) => {
    const high = toNumber(candle.high);
    const low = toNumber(candle.low);

    if (
      high === null ||
      low === null ||
      high < low
    ) {
      return null;
    }

    if (index === 0) {
      return high - low;
    }

    const previousClose = toNumber(
      candles[index - 1].close
    );

    if (previousClose === null) {
      return null;
    }

    return Math.max(
      high - low,
      Math.abs(high - previousClose),
      Math.abs(low - previousClose)
    );
  });
}

// ==========================================
// 14. WILDER SMOOTHING
// ==========================================

export function calculateRMA(
  values,
  period = 14
) {
  const data = normalizeValues(values);

  const length =
    normalizePeriod(period, 14);

  const result =
    Array(data.length).fill(null);

  let previous = null;
  let sum = 0;
  let count = 0;

  for (let i = 0; i < data.length; i++) {
    const value = data[i];

    if (value === null) {
      previous = null;
      sum = 0;
      count = 0;
      continue;
    }

    if (previous === null) {
      sum += value;
      count++;

      if (count === length) {
        previous = sum / length;
        result[i] = previous;
      }

      continue;
    }

    previous =
      (
        previous * (length - 1) +
        value
      ) / length;

    result[i] = previous;
  }

  return result;
}

// ==========================================
// 15. AVERAGE TRUE RANGE
// ATR measures price volatility.
// ==========================================

export function calculateATR(
  candles,
  period = CHART_CONFIG.atrPeriod
) {
  return calculateRMA(
    calculateTrueRange(candles),
    period
  );
}

// ==========================================
// 16. VOLUME ANALYTICS
// Missing volume remains unavailable.
// ==========================================

export function calculateVolumeStatistics(
  candles
) {
  const available = candles
    .map((item) => toNumber(item.volume))
    .filter(
      (value) =>
        value !== null && value >= 0
    );

  if (available.length === 0) {
    return {
      available: false,
      complete: false,
      total: null,
      average: null,
      maximum: null,
      latest: null,
    };
  }

  const total = available.reduce(
    (sum, value) => sum + value,
    0
  );

  return {
    available: true,

    complete:
      available.length === candles.length,

    total,

    average:
      total / available.length,

    maximum: Math.max(...available),

    latest: toNumber(
      candles.at(-1)?.volume
    ),

    synthetic: candles.some(
      (item) => item.synthetic
    ),
  };
}

// ==========================================
// 17. TIMEFRAME VALIDATION
// ==========================================

export function getTimeframeSeconds(
  timeframe
) {
  return TIMEFRAME_SECONDS[timeframe]
    ?? null;
}

function getBucketTime(time, timeframe) {
  if (timeframe === "1M") {
    const date = new Date(time * 1000);

    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      1
    ) / 1000;
  }

  const seconds =
    getTimeframeSeconds(timeframe);

  if (!seconds) return null;

  // Weekly buckets begin Monday UTC.

  const offset =
    timeframe === "1w"
      ? 345600
      : 0;

  return (
    Math.floor(
      (time - offset) / seconds
    ) * seconds + offset
  );
}

// ==========================================
// 18. OHLC TIMEFRAME AGGREGATION
// Aggregates existing candles.
// Does not fabricate missing intervals.
// ==========================================

export function aggregateCandles(
  candles,
  targetTimeframe,
  {
    sourceTimeframe,
    allowSampleIndex = false,
  } = {}
) {
  const sourceSeconds =
    getTimeframeSeconds(sourceTimeframe);

  const targetSeconds =
    getTimeframeSeconds(targetTimeframe);

  if (!sourceSeconds) {
    throw new Error(
      "A valid source timeframe is required."
    );
  }

  if (
    !targetSeconds &&
    targetTimeframe !== "1M"
  ) {
    throw new Error(
      "Unsupported target timeframe."
    );
  }

  if (
    targetSeconds &&
    (
      targetSeconds < sourceSeconds ||
      targetSeconds % sourceSeconds !== 0
    )
  ) {
    throw new Error(
      "Target timeframe must be a compatible larger interval."
    );
  }

  if (
    targetTimeframe === "1M" &&
    86400 % sourceSeconds !== 0
  ) {
    throw new Error(
      "Monthly aggregation requires daily or compatible intraday candles."
    );
  }

  const data = normalizeCandles(
    candles,
    {
      allowSampleIndex,
      sampleInterval: sourceSeconds,
    }
  );

  const buckets = new Map();

  for (const candle of data) {
    const time = getBucketTime(
      candle.time,
      targetTimeframe
    );

    if (time === null) continue;

    const end =
      targetTimeframe === "1M"
        ? Date.UTC(
            new Date(time * 1000).getUTCFullYear(),
            new Date(time * 1000).getUTCMonth() + 1,
            1
          ) / 1000
        : time + targetSeconds;

    if (candle.time + sourceSeconds > end) {
      throw new Error(
        "Source candle crosses target interval boundary."
      );
    }

    const existing = buckets.get(time);

    if (!existing) {
      buckets.set(time, {
        ...candle,
        time,
        observations: 1,
      });

      continue;
    }

    existing.high = Math.max(
      existing.high,
      candle.high
    );

    existing.low = Math.min(
      existing.low,
      candle.low
    );

    existing.close = candle.close;

    existing.volume =
      existing.volume === null ||
      candle.volume === null
        ? null
        : existing.volume + candle.volume;

    existing.synthetic =
      existing.synthetic ||
      candle.synthetic;

    existing.observations++;
  }

  return [...buckets.values()]
    .sort((a, b) => a.time - b.time);
}

// ==========================================
// 19. CHART SERIES DATA
// Compatible with Lightweight Charts v5.
// ==========================================

export function createPriceSeries(
  candles,
  chartType = "candlestick"
) {
  const type =
    SUPPORTED_CHART_TYPES.includes(chartType)
      ? chartType
      : "candlestick";

  if (
    type === "line" ||
    type === "area"
  ) {
    return candles.map((candle) => ({
      time: candle.time,
      value: candle.close,
    }));
  }

  return candles.map((candle) => ({
    time: candle.time,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
  }));
}

// ==========================================
// 20. INDICATOR SERIES DATA
// Preserve gaps and warm-up periods.
// ==========================================

export function createIndicatorSeries(
  candles,
  values
) {
  return candles.map((candle, index) => {
    const value = values[index];

    if (
      value === null ||
      !Number.isFinite(value)
    ) {
      return {
        time: candle.time,
      };
    }

    return {
      time: candle.time,
      value,
    };
  });
}

// ==========================================
// 21. VOLUME HISTOGRAM SERIES
// ==========================================

export function createVolumeSeries(
  candles,
  theme = "dark"
) {
  const rising =
    theme === "light"
      ? "#08765366"
      : "#56dcb066";

  const falling =
    theme === "light"
      ? "#c83d5066"
      : "#ff7b8566";

  return candles.map((candle) => {
    if (
      candle.volume === null ||
      !Number.isFinite(candle.volume)
    ) {
      return {
        time: candle.time,
      };
    }

    return {
      time: candle.time,
      value: candle.volume,

      color:
        candle.close >= candle.open
          ? rising
          : falling,
    };
  });
}

// ==========================================
// 22. MACD HISTOGRAM SERIES
// ==========================================

export function createMACDHistogram(
  candles,
  values
) {
  return candles.map((candle, index) => {
    const value = values[index];

    if (
      value === null ||
      !Number.isFinite(value)
    ) {
      return {
        time: candle.time,
      };
    }

    return {
      time: candle.time,
      value,

      color:
        value >= 0
          ? "#26b88a"
          : "#e35b6a",
    };
  });
}

// ==========================================
// 23. PREMIUM CHART THEMES
// ==========================================

export const CHART_THEMES = Object.freeze({
  dark: Object.freeze({
    background: "#08090b",
    surface: "#191a1d",
    text: "#b7bac2",
    grid: "#ffffff0d",
    border: "#ffffff17",

    gold: "#efc872",
    up: "#56dcb0",
    down: "#ff7b85",

    sma: "#efc872",
    ema: "#6e9eff",
    rsi: "#a78bfa",
    macd: "#6e9eff",
    signal: "#f59e0b",
    bollinger: "#a78bfa",
    atr: "#2dd4bf",
  }),

  light: Object.freeze({
    background: "#ffffff",
    surface: "#f7f8fa",
    text: "#545861",
    grid: "#17191f0d",
    border: "#dedfe4",

    gold: "#94651d",
    up: "#087653",
    down: "#c83d50",

    sma: "#94651d",
    ema: "#245fc7",
    rsi: "#7047c5",
    macd: "#245fc7",
    signal: "#b66b0b",
    bollinger: "#7047c5",
    atr: "#087e80",
  }),
});

export function getChartTheme(
  theme = "dark"
) {
  return theme === "light"
    ? CHART_THEMES.light
    : CHART_THEMES.dark;
}

// ==========================================
// 24. LIGHTWEIGHT CHART OPTIONS
// ==========================================

export function getChartOptions({
  theme = "dark",
  showGrid = true,
  height = 360,
  synthetic = false,
} = {}) {
  const colors = getChartTheme(theme);

  const safeHeight = Math.min(
    1200,
    Math.max(
      160,
      toNumber(height) ?? 360
    )
  );

  return {
    autoSize: true,
    height: safeHeight,

    layout: {
      background: {
        type: "solid",
        color: colors.background,
      },

      textColor: colors.text,
      fontSize: 11,
      fontFamily:
        "Inter, system-ui, sans-serif",

      attributionLogo: true,
    },

    grid: {
      vertLines: {
        visible: showGrid,
        color: colors.grid,
      },

      horzLines: {
        visible: showGrid,
        color: colors.grid,
      },
    },

    rightPriceScale: {
      borderColor: colors.border,

      scaleMargins: {
        top: 0.12,
        bottom: 0.12,
      },
    },

    timeScale: {
      borderColor: colors.border,
      timeVisible: !synthetic,
      secondsVisible: false,
      visible: !synthetic,
      rightOffset: 5,
    },

    crosshair: {
      vertLine: {
        color: colors.gold,
        width: 1,
        style: 2,
        labelBackgroundColor: "#94651d",
      },

      horzLine: {
        color: colors.gold,
        width: 1,
        style: 2,
        labelBackgroundColor: "#94651d",
      },
    },

    handleScroll: true,
    handleScale: true,
  };
}

// ==========================================
// 25. SERIES APPEARANCE
// ==========================================

export function getSeriesOptions(
  chartType = "candlestick",
  theme = "dark",
  precision = 2
) {
  const colors = getChartTheme(theme);

  const digits = Math.max(
    0,
    Math.min(
      10,
      Math.floor(toNumber(precision) ?? 2)
    )
  );

  const priceFormat = {
    type: "price",
    precision: digits,
    minMove: 10 ** -digits,
  };

  if (chartType === "line") {
    return {
      color: colors.gold,
      lineWidth: 2,
      priceFormat,
    };
  }

  if (chartType === "area") {
    return {
      lineColor: colors.gold,
      topColor: `${colors.gold}40`,
      bottomColor: `${colors.gold}00`,
      lineWidth: 2,
      priceFormat,
    };
  }

  if (chartType === "bar") {
    return {
      upColor: colors.up,
      downColor: colors.down,
      openVisible: true,
      thinBars: false,
      priceFormat,
    };
  }

  return {
    upColor: colors.up,
    downColor: colors.down,

    borderVisible: false,

    wickUpColor: colors.up,
    wickDownColor: colors.down,

    priceFormat,
  };
}

// ==========================================
// 26. MARKET PRICE PRECISION
// ==========================================

export function getMarketPrecision(
  market
) {
  if (market?.category === "forex") {
    return (
      market.quote === "JPY" ||
      market.currency === "JPY"
    )
      ? 3
      : 5;
  }

  const price = toNumber(market?.price);

  if (price === null || price <= 0) {
    return 2;
  }

  if (price >= 1) return 2;
  if (price >= 0.01) return 4;

  return 8;
}

// ==========================================
// 27. CHART STATISTICS
// ==========================================

export function getChartStatistics(
  candles
) {
  if (!candles.length) {
    return null;
  }

  const first = candles[0];
  const last = candles.at(-1);

  const change =
    last.close - first.open;

  return {
    observations: candles.length,

    open: first.open,

    close: last.close,

    high: Math.max(
      ...candles.map((item) => item.high)
    ),

    low: Math.min(
      ...candles.map((item) => item.low)
    ),

    change,

    changePercent:
      first.open > 0
        ? change / first.open * 100
        : null,

    startTime: first.time,
    endTime: last.time,

    volume:
      calculateVolumeStatistics(candles),

    synthetic: candles.some(
      (item) => item.synthetic
    ),
  };
}

// ==========================================
// 28. COMPLETE INDICATOR ENGINE
// ==========================================

export function calculateIndicators(
  candles,
  {
    smaPeriod = 20,
    emaPeriod = 20,
    rsiPeriod = 14,
    atrPeriod = 14,
    bollingerPeriod = 20,
    bollingerDeviation = 2,
    macdFastPeriod = 12,
    macdSlowPeriod = 26,
    macdSignalPeriod = 9,
  } = {}
) {
  const closes =
    getClosePrices(candles);

  const sma = calculateSMA(
    closes,
    smaPeriod
  );

  const ema = calculateEMA(
    closes,
    emaPeriod
  );

  const rsi = calculateRSI(
    closes,
    rsiPeriod
  );

  const atr = calculateATR(
    candles,
    atrPeriod
  );

  const bollinger =
    calculateBollingerBands(
      closes,
      bollingerPeriod,
      bollingerDeviation
    );

  const macd = calculateMACD(
    closes,
    {
      fastPeriod: macdFastPeriod,
      slowPeriod: macdSlowPeriod,
      signalPeriod: macdSignalPeriod,
    }
  );

  return {
    sma: createIndicatorSeries(
      candles,
      sma
    ),

    ema: createIndicatorSeries(
      candles,
      ema
    ),

    rsi: createIndicatorSeries(
      candles,
      rsi
    ),

    atr: createIndicatorSeries(
      candles,
      atr
    ),

    bollinger: {
      upper: createIndicatorSeries(
        candles,
        bollinger.upper
      ),

      middle: createIndicatorSeries(
        candles,
        bollinger.middle
      ),

      lower: createIndicatorSeries(
        candles,
        bollinger.lower
      ),
    },

    macd: {
      line: createIndicatorSeries(
        candles,
        macd.macd
      ),

      signal: createIndicatorSeries(
        candles,
        macd.signal
      ),

      histogram: createMACDHistogram(
        candles,
        macd.histogram
      ),
    },
  };
}

// ==========================================
// 29. INDICATOR AVAILABILITY
// ==========================================

export function hasIndicatorData(series) {
  return (
    Array.isArray(series) &&
    series.some(
      (item) =>
        Number.isFinite(item.value)
    )
  );
}

// ==========================================
// 30. COMPLETE CHART PREPARATION
// ==========================================

export function prepareChartData(
  rawCandles,
  {
    chartType = "candlestick",
    theme = "dark",
    showGrid = true,
    height = 360,
    market = null,
    indicatorSettings = {},
    allowSampleIndex = false,
  } = {}
) {
  const validation = validateChartData(
    rawCandles,
    { allowSampleIndex }
  );

  const candles = validation.candles;

  const type =
    SUPPORTED_CHART_TYPES.includes(chartType)
      ? chartType
      : "candlestick";

  const indicators = calculateIndicators(
    candles,
    indicatorSettings
  );

  const precision =
    getMarketPrecision(market);

  const statistics =
    getChartStatistics(candles);

  return {
    valid: validation.valid,

    source:
      validation.synthetic
        ? "sample"
        : "unverified",

    synthetic:
      validation.synthetic === true,

    chartType: type,

    candles,

    priceSeries: createPriceSeries(
      candles,
      type
    ),

    volumeSeries: createVolumeSeries(
      candles,
      theme
    ),

    indicators,

    statistics,

    validation,

    chartOptions: getChartOptions({
      theme,
      showGrid,
      height,
      synthetic: validation.synthetic,
    }),

    seriesOptions: getSeriesOptions(
      type,
      theme,
      precision
    ),

    availability: {
      sma: hasIndicatorData(
        indicators.sma
      ),

      ema: hasIndicatorData(
        indicators.ema
      ),

      rsi: hasIndicatorData(
        indicators.rsi
      ),

      atr: hasIndicatorData(
        indicators.atr
      ),

      macd: hasIndicatorData(
        indicators.macd.line
      ),

      macdSignal: hasIndicatorData(
        indicators.macd.signal
      ),

      bollinger: hasIndicatorData(
        indicators.bollinger.middle
      ),

      volume:
        statistics?.volume.available
          === true,
    },
  };
}

// ==========================================
// 31. PREPARE EXISTING MARKET ENGINE DATA
// ==========================================

export function prepareMarketChart(
  market,
  options = {}
) {
  if (
    !market ||
    !Array.isArray(market.candles)
  ) {
    return null;
  }

  return prepareChartData(
    market.candles,
    {
      ...options,
      market,

      allowSampleIndex:
        market.synthetic === true,
    }
  );
}

// ==========================================
// 32. PUBLIC CHART ENGINE INTERFACE
// ==========================================

export const chartEngine = Object.freeze({
  normalizeTimestamp,
  normalizeCandle,
  normalizeCandles,
  validateChartData,

  getClosePrices,

  calculateSMA,
  calculateEMA,
  calculateRSI,
  calculateMACD,
  calculateBollingerBands,
  calculateTrueRange,
  calculateRMA,
  calculateATR,
  calculateVolumeStatistics,

  getTimeframeSeconds,
  aggregateCandles,

  createPriceSeries,
  createIndicatorSeries,
  createVolumeSeries,
  createMACDHistogram,

  getChartTheme,
  getChartOptions,
  getSeriesOptions,
  getMarketPrecision,
  getChartStatistics,

  calculateIndicators,
  hasIndicatorData,

  prepareChartData,
  prepareMarketChart,
});

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED FINANCIAL CHART ENGINE V1
// ==========================================
