
"use client";

// SPL TRADEX PRO
// ULTRA PREMIUM PROFESSIONAL MARKET CHART V2.0
// ACTUAL PROVIDER HISTORICAL DATA

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  createChart,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
  BarSeries,
  HistogramSeries,
} from "lightweight-charts";

import {
  ChartCandlestick,
  Maximize,
  Minimize,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Settings2,
  Activity,
  Grid3X3,
  BarChart3,
  AlertCircle,
  RefreshCw,
  LoaderCircle,
  Clock3,
  ShieldCheck,
  Check,
  X,
} from "lucide-react";

import {
  useAppPreferences,
  useAppChartPreferences,
} from "@/context/AppPreferencesContext";

import { useMarket } from "@/context/MarketContext";

import {
  prepareMarketChart,
  getChartTheme,
} from "@/lib/chart-engine";

import {
  formatAssetPrice,
} from "@/lib/market-engine";

// 01. CHART CONFIGURATION

const CONFIG = Object.freeze({
  version: "2.0.0",
  provider: "Twelve Data",
  candleLimit: 100,
  streamingEnabled: false,
  realTradingEnabled: false,
});

const TIMEFRAMES = [
  ["1m", "1m"],
  ["5m", "5m"],
  ["15m", "15m"],
  ["30m", "30m"],
  ["1h", "1H"],
  ["4h", "4H"],
  ["1d", "1D"],
  ["1w", "1W"],
  ["1M", "1M"],
];

const CHART_TYPES = [
  {
    id: "candlestick",
    label: "Candle",
    series: CandlestickSeries,
  },
  {
    id: "line",
    label: "Line",
    series: LineSeries,
  },
  {
    id: "area",
    label: "Area",
    series: AreaSeries,
  },
  {
    id: "bar",
    label: "Bar",
    series: BarSeries,
  },
];

const INDICATORS = [
  ["sma", "SMA", "Simple Moving Average · 20"],
  ["ema", "EMA", "Exponential Moving Average · 20"],
  ["bollinger", "Bollinger Bands", "Volatility · 20, 2"],
  ["rsi", "RSI", "Relative Strength Index · 14"],
  ["macd", "MACD", "Momentum · 12, 26, 9"],
  ["atr", "ATR", "Average True Range · 14"],
];

const DEFAULT_INDICATORS = {
  sma: false,
  ema: false,
  bollinger: false,
  rsi: false,
  macd: false,
  atr: false,
};

// 02. VALIDATION UTILITIES

function validNumber(value) {
  return typeof value === "number" &&
    Number.isFinite(value);
}

function formatDate(value) {
  if (!value) return "Unavailable";

  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? date.toLocaleString()
    : "Unavailable";
}

function normalizeCandles(records) {
  if (!Array.isArray(records)) return [];

  const unique = new Map();

  for (const item of records) {
    if (!item || item.synthetic === true) continue;

    const {
      time,
      open,
      high,
      low,
      close,
    } = item;

    if (
      !Number.isSafeInteger(time) ||
      time <= 0 ||
      time > Date.now() / 1000 + 60 ||
      ![open, high, low, close].every(
        (value) => validNumber(value) && value > 0
      ) ||
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) continue;

    unique.set(time, {
      time,
      open,
      high,
      low,
      close,
      volume:
        validNumber(item.volume) && item.volume >= 0
          ? item.volume
          : null,
      synthetic: false,
    });
  }

  return [...unique.values()].sort(
    (a, b) => a.time - b.time
  );
}

// 03. PREMIUM TOOLBAR BUTTON

function ChartButton({
  icon: Icon,
  children,
  active = false,
  disabled = false,
  label,
  onClick,
  ...props
}) {
  return (
    <button
      {...props}
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
      style={{
        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",

        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",

        background: active
          ? "color-mix(in srgb, var(--app-accent) 12%, transparent)"
          : "var(--app-surface)",
      }}
    >
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
    </button>
  );
}

// 04. CHART INFORMATION

function ChartInfo({ label, value, color }) {
  return (
    <div className="min-w-0">
      <p className="app-muted text-[10px] uppercase tracking-wider">
        {label}
      </p>

      <p
        className="mt-1 text-xs font-semibold tabular-nums"
        style={{ color }}
      >
        {value ?? "—"}
      </p>
    </div>
  );
}

// 05. PROFESSIONAL CHART COMPONENT

export default function ProfessionalChart({
  market: suppliedMarket = null,
  marketId = null,
  height = 380,
  className = "",
  showHeader = true,
  showToolbar = true,
  showStatistics = true,
}) {
  const context = useMarket();

  const {
    preferences,
    feedback,
    setChartTimeframe,
  } = useAppPreferences();

  const {
    chartType,
    showVolume,
    showGrid,
    setChartType,
    setShowVolume,
    setShowGrid,
  } = useAppChartPreferences();

  const selectedId =
    marketId ||
    suppliedMarket?.id ||
    context.selectedMarketId;

  // Always resolve current context data.
  // Never trust synthetic prices from older pages.

  const market = context.getMarket(selectedId);

  const theme = preferences.theme;

  const timeframe = TIMEFRAMES.some(
    ([id]) => id === preferences.chartTimeframe
  )
    ? preferences.chartTimeframe
    : "1h";

  const colors = useMemo(
    () => getChartTheme(theme),
    [theme]
  );

  const baseHeight = Number.isFinite(Number(height))
    ? Math.min(1000, Math.max(260, Number(height)))
    : 380;

  const restricted =
    context.connectionStatus?.status === "restricted";

  // 06. COMPONENT STATE

  const [indicators, setIndicators] = useState({
    ...DEFAULT_INDICATORS,
  });

  const [indicatorPanelOpen, setIndicatorPanelOpen] =
    useState(false);

  const [fullscreen, setFullscreen] = useState(false);

  const [fullscreenSupported, setFullscreenSupported] =
    useState(false);

  const [fullscreenError, setFullscreenError] =
    useState("");

  const [renderError, setRenderError] = useState("");

  const [requestNotice, setRequestNotice] = useState("");

  const [requesting, setRequesting] = useState(false);

  const [hoveredCandle, setHoveredCandle] = useState(null);

  const [retryKey, setRetryKey] = useState(0);

  // 07. CHART REFERENCES

  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const chartRef = useRef(null);

  const visibleRangeRef = useRef(null);
  const previousChartKeyRef = useRef(null);

  const mountedRef = useRef(false);
  const requestLockRef = useRef(false);
  const currentKeyRef = useRef(null);

  const chartKey = `${selectedId}:${timeframe}`;

  // 08. PROVIDER CHART DATA

  const historicalData = context.getChartData(
    selectedId,
    timeframe
  );

  const candles = useMemo(() => {
    if (
      restricted ||
      !historicalData ||
      historicalData.id !== selectedId ||
      historicalData.timeframe !== timeframe ||
      historicalData.source !== "twelve_data" ||
      historicalData.synthetic !== false
    ) return [];

    return normalizeCandles(historicalData.candles);
  }, [
    historicalData,
    selectedId,
    timeframe,
    restricted,
  ]);

  const chartMarket = useMemo(() => {
    if (!market || !candles.length) return null;

    return {
      ...market,
      candles,
      values: candles.map((item) => item.close),
      chartTimeframe: timeframe,
      chartSource: "twelve_data",
      source: "twelve_data",
      synthetic: false,
      isLive: false,
      tradable: false,
    };
  }, [market, candles, timeframe]);

  // 09. TECHNICAL ANALYSIS ENGINE

  const prepared = useMemo(() => {
    if (!chartMarket) return null;

    try {
      return prepareMarketChart(chartMarket, {
        chartType,
        theme,
        showGrid,
        height: baseHeight,
      });
    } catch {
      return null;
    }
  }, [
    chartMarket,
    chartType,
    theme,
    showGrid,
    baseHeight,
  ]);

  const availability = prepared?.availability;

  const activeIndicators = INDICATORS.filter(
    ([id]) => indicators[id] && availability?.[id]
  );

  const lowerPaneCount = activeIndicators.filter(
    ([id]) => ["rsi", "macd", "atr"].includes(id)
  ).length;

  const chartHeight =
    baseHeight + lowerPaneCount * 130;

  // 10. LIFECYCLE AND FULLSCREEN

  useEffect(() => {
    mountedRef.current = true;

    setFullscreenSupported(
      Boolean(
        document.fullscreenEnabled &&
        wrapperRef.current?.requestFullscreen
      )
    );

    function handleFullscreenChange() {
      setFullscreen(
        document.fullscreenElement === wrapperRef.current
      );
    }

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      mountedRef.current = false;

      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  useEffect(() => {
    currentKeyRef.current = chartKey;

    setHoveredCandle(null);
    setRequestNotice("");
    setRenderError("");
  }, [chartKey]);

  // 11. MANUAL HISTORICAL DATA REQUEST

  async function loadChart() {
    if (
      !context.ready ||
      !context.online ||
      restricted ||
      !market?.providerSupported ||
      requestLockRef.current ||
      context.chartLoading
    ) return;

    requestLockRef.current = true;

    const requestedKey = chartKey;

    setRequesting(true);
    setRequestNotice("");

    try {
      const result = await context.refreshChart(
        selectedId,
        timeframe,
        CONFIG.candleLimit
      );

      if (
        !mountedRef.current ||
        currentKeyRef.current !== requestedKey
      ) return;

      if (result.success) {
        setRequestNotice(
          result.cached
            ? "Loaded cached historical candles."
            : "Historical candles updated."
        );

        void feedback("success");
      } else {
        const message =
          result.reason === "cooldown"
            ? "Wait at least 60 seconds between chart requests."
            : result.reason === "busy"
              ? "Another chart request is in progress."
              : "Historical data unavailable. Check market access.";

        setRequestNotice(message);

        void feedback("error");
      }
    } catch {
      if (
        mountedRef.current &&
        currentKeyRef.current === requestedKey
      ) {
        setRequestNotice("Unable to load historical candles.");
      }
    } finally {
      requestLockRef.current = false;

      if (mountedRef.current) {
        setRequesting(false);
      }
    }
  }

  // 12. LIGHTWEIGHT CHARTS LIFECYCLE

  useEffect(() => {
    const container = containerRef.current;

    if (
      !container ||
      !prepared?.valid ||
      !candles.length ||
      restricted
    ) return;

    let chart = null;
    let crosshairHandler = null;
    let rangeHandler = null;

    setRenderError("");
    setHoveredCandle(null);

    if (previousChartKeyRef.current !== chartKey) {
      previousChartKeyRef.current = chartKey;
      visibleRangeRef.current = null;
    }

    try {
      chart = createChart(container, {
        ...prepared.chartOptions,

        autoSize: true,

        layout: {
          ...prepared.chartOptions.layout,

          panes: {
            separatorColor: colors.border,
            separatorHoverColor: colors.gold,
            enableResize: true,
          },
        },

        timeScale: {
          ...prepared.chartOptions.timeScale,
          timeVisible: true,
          secondsVisible: false,
        },
      });

      chartRef.current = chart;

      // 13. PRIMARY PRICE SERIES

      const selectedType = CHART_TYPES.find(
        (item) => item.id === chartType
      ) || CHART_TYPES[0];

      const mainSeries = chart.addSeries(
        selectedType.series,
        prepared.seriesOptions,
        0
      );

      mainSeries.setData(prepared.priceSeries);

      // 14. VOLUME HISTOGRAM

      if (showVolume && availability?.volume) {
        const volumeSeries = chart.addSeries(
          HistogramSeries,
          {
            priceScaleId: "volume",

            priceFormat: {
              type: "volume",
            },

            priceLineVisible: false,
            lastValueVisible: false,
          },
          0
        );

        // Missing volume is omitted, not replaced with zero.

        const volumeData = candles
          .filter((item) => validNumber(item.volume))
          .map((item) => ({
            time: item.time,
            value: item.volume,
            color: item.close >= item.open
              ? colors.up
              : colors.down,
          }));

        volumeSeries.setData(volumeData);

        volumeSeries.priceScale().applyOptions({
          scaleMargins: {
            top: 0.82,
            bottom: 0,
          },
        });
      }

      // 15. TECHNICAL INDICATOR HELPER

      function addIndicatorLine({
        data,
        color,
        title,
        pane = 0,
        lineWidth = 1,
        priceFormat,
      }) {
        if (!Array.isArray(data) || !data.length) {
          return null;
        }

        const series = chart.addSeries(
          LineSeries,
          {
            color,
            title,
            lineWidth,

            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,

            priceFormat:
              priceFormat ||
              prepared.seriesOptions.priceFormat,
          },
          pane
        );

        series.setData(data);

        return series;
      }

      // 16. SMA 20

      if (indicators.sma && availability?.sma) {
        addIndicatorLine({
          data: prepared.indicators.sma,
          color: colors.sma,
          title: "SMA 20",
          lineWidth: 2,
        });
      }

      // 17. EMA 20

      if (indicators.ema && availability?.ema) {
        addIndicatorLine({
          data: prepared.indicators.ema,
          color: colors.ema,
          title: "EMA 20",
          lineWidth: 2,
        });
      }

      // 18. BOLLINGER BANDS

      if (
        indicators.bollinger &&
        availability?.bollinger
      ) {
        const bands = prepared.indicators.bollinger;

        for (const [key, label] of [
          ["upper", "BB Upper"],
          ["middle", "BB Middle"],
          ["lower", "BB Lower"],
        ]) {
          addIndicatorLine({
            data: bands[key],
            color: colors.bollinger,
            title: label,
          });
        }
      }

      let nextPane = 1;

      // 19. RSI 14

      if (indicators.rsi && availability?.rsi) {
        const series = addIndicatorLine({
          data: prepared.indicators.rsi,
          color: colors.rsi,
          title: "RSI 14",
          pane: nextPane++,
          lineWidth: 2,

          priceFormat: {
            type: "price",
            precision: 2,
            minMove: 0.01,
          },
        });

        if (series) {
          series.applyOptions({
            autoscaleInfoProvider: () => ({
              priceRange: {
                minValue: 0,
                maxValue: 100,
              },
            }),
          });

          for (const level of [30, 70]) {
            series.createPriceLine({
              price: level,
              color: colors.text,
              lineWidth: 1,
              lineStyle: 2,
              axisLabelVisible: true,
              title: String(level),
            });
          }
        }
      }

      // 20. MACD INDICATOR

      if (indicators.macd && availability?.macd) {
        const pane = nextPane++;
        const macd = prepared.indicators.macd;

        addIndicatorLine({
          data: macd.line,
          color: colors.macd,
          title: "MACD",
          pane,
          lineWidth: 2,
        });

        if (availability.macdSignal) {
          addIndicatorLine({
            data: macd.signal,
            color: colors.signal,
            title: "Signal",
            pane,
          });

          const histogram = chart.addSeries(
            HistogramSeries,
            {
              title: "MACD Histogram",
              priceLineVisible: false,
              lastValueVisible: false,
              priceFormat: prepared.seriesOptions.priceFormat,
            },
            pane
          );

          histogram.setData(macd.histogram);
        }
      }

      // 21. ATR INDICATOR

      if (indicators.atr && availability?.atr) {
        addIndicatorLine({
          data: prepared.indicators.atr,
          color: colors.atr,
          title: "ATR 14",
          pane: nextPane++,
          lineWidth: 2,
        });
      }

      // 22. ADVANCED PANE MANAGEMENT

      chart.panes().forEach((pane, index) => {
        pane.setStretchFactor(index === 0 ? 3 : 1);
      });

      // 23. CROSSHAIR ENGINE

      const candleMap = new Map(
        candles.map((item) => [item.time, item])
      );

      crosshairHandler = (param) => {
        if (
          param.time === undefined ||
          !param.point
        ) {
          setHoveredCandle(null);
          return;
        }

        setHoveredCandle(
          candleMap.get(param.time) || null
        );
      };

      chart.subscribeCrosshairMove(crosshairHandler);

      // 24. PRESERVE VISIBLE RANGE

      if (visibleRangeRef.current) {
        chart.timeScale().setVisibleLogicalRange(
          visibleRangeRef.current
        );
      } else {
        chart.timeScale().fitContent();
      }

      rangeHandler = (range) => {
        if (
          range &&
          validNumber(range.from) &&
          validNumber(range.to)
        ) {
          visibleRangeRef.current = range;
        }
      };

      chart.timeScale()
        .subscribeVisibleLogicalRangeChange(rangeHandler);

    } catch {
      if (chart) {
        chart.remove();
        chart = null;
      }

      chartRef.current = null;

      setRenderError(
        "Unable to initialize the professional chart."
      );
    }

    // 25. RESOURCE CLEANUP

    return () => {
      if (chart) {
        if (crosshairHandler) {
          chart.unsubscribeCrosshairMove(crosshairHandler);
        }

        if (rangeHandler) {
          chart.timeScale()
            .unsubscribeVisibleLogicalRangeChange(rangeHandler);
        }

        chart.remove();
      }

      chartRef.current = null;
    };
  }, [
    prepared,
    candles,
    chartKey,
    chartType,
    colors,
    indicators,
    availability,
    showVolume,
    restricted,
    retryKey,
  ]);

  // 26. TIMEFRAME CONTROLLER

  function changeTimeframe(next) {
    if (next === timeframe) return;

    setChartTimeframe(next);
    setRequestNotice("");

    void feedback("click");
  }

  // 27. ZOOM CONTROLLER

  function zoomChart(direction) {
    const chart = chartRef.current;

    if (!chart) return;

    const scale = chart.timeScale();
    const range = scale.getVisibleLogicalRange();

    if (!range) return;

    const width = range.to - range.from;

    if (width <= 0) return;

    const multiplier =
      direction === "in" ? 0.8 : 1.25;

    const nextWidth = Math.min(
      Math.max(5, candles.length * 2),
      Math.max(5, width * multiplier)
    );

    const center = (range.from + range.to) / 2;

    scale.setVisibleLogicalRange({
      from: center - nextWidth / 2,
      to: center + nextWidth / 2,
    });

    void feedback("click");
  }

  // 28. RESET CHART VIEW

  function resetChartView() {
    const chart = chartRef.current;

    if (!chart) return;

    visibleRangeRef.current = null;

    chart.timeScale().fitContent();

    chart.priceScale("right").applyOptions({
      autoScale: true,
    });

    void feedback("click");
  }

  // 29. FULLSCREEN CONTROLLER

  async function toggleFullscreen() {
    const element = wrapperRef.current;

    if (!element) return;

    setFullscreenError("");

    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else {
        await element.requestFullscreen();
      }

      void feedback("click");
    } catch {
      setFullscreenError(
        "Fullscreen is unavailable in this browser."
      );
    }
  }

  // 30. CURRENT CANDLE INFORMATION

  const currentCandle =
    hoveredCandle || candles.at(-1) || null;

  const candleChange =
    currentCandle && currentCandle.open > 0
      ? (
          (currentCandle.close - currentCandle.open) /
          currentCandle.open
        ) * 100
      : null;

  const changeColor =
    candleChange === null
      ? colors.text
      : candleChange >= 0
        ? colors.up
        : colors.down;

  const formatPrice = (value) =>
    validNumber(value) && value > 0
      ? formatAssetPrice(market, value)
      : "—";

  const quoteAvailable =
    !restricted &&
    market?.source === "twelve_data" &&
    market?.synthetic === false &&
    validNumber(market.price) &&
    market.price > 0;

  const canLoad =
    context.ready &&
    context.online &&
    !restricted &&
    market?.providerSupported &&
    !context.chartLoading &&
    !requesting;

  const chartValid =
    Boolean(prepared?.valid) &&
    candles.length > 0 &&
    !renderError &&
    !restricted;

  // 31. PROFESSIONAL CHART UI

  return (
    <section
      ref={wrapperRef}
      aria-label="Professional historical market chart"
      className={`premium-card min-w-0 overflow-hidden rounded-[26px] border ${
        fullscreen
          ? "flex h-full w-full flex-col overflow-y-auto rounded-none"
          : ""
      } ${className}`}
      style={{
        background: colors.background,
        color: colors.text,
        borderColor: colors.border,
      }}
    >

      {/* MARKET HEADER */}

      {showHeader && (
        <header
          className="flex flex-wrap items-center justify-between gap-4 border-b p-5"
          style={{ borderColor: colors.border }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold"
              style={{
                color: colors.gold,
                background:
                  "color-mix(in srgb, var(--app-accent) 12%, transparent)",
              }}
            >
              {market?.icon || <ChartCandlestick size={22} />}
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-semibold">
                {market?.pair || "Select market"}
              </h2>

              <p className="app-muted mt-1 text-xs">
                {market?.name || "Professional chart"}
              </p>
            </div>
          </div>

          <div className="text-right">
            <p
              className="text-xl font-semibold tabular-nums"
              style={{ color: colors.gold }}
            >
              {quoteAvailable ? formatPrice(market.price) : "—"}
            </p>

            <p className="app-muted mt-1 text-[10px]">
              {quoteAvailable
                ? `Provider quote · ${market.freshness || "unknown"}`
                : "Provider quote unavailable"}
            </p>
          </div>
        </header>
      )}

      {/* DATA CONNECTION */}

      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"
        style={{ borderColor: colors.border }}
      >
        <span
          className="flex items-center gap-2 text-xs"
          style={{ color: colors.gold }}
        >
          <Activity size={15} />

          {restricted
            ? "Private access required"
            : candles.length
              ? "Historical provider data"
              : "Awaiting historical data"}
        </span>

        <ChartButton
          icon={RefreshCw}
          label="Load historical candles"
          disabled={!canLoad}
          onClick={loadChart}
        >
          {requesting || context.chartLoading
            ? "Loading..."
            : candles.length
              ? "Refresh chart"
              : "Load chart"}
        </ChartButton>
      </div>

      {/* TIMEFRAME SELECTOR */}

      {showToolbar && (
        <>
          <div
            className="flex gap-2 overflow-x-auto border-b p-3"
            style={{ borderColor: colors.border }}
          >
            {TIMEFRAMES.map(([id, label]) => (
              <ChartButton
                key={id}
                label={`${label} timeframe`}
                active={timeframe === id}
                aria-pressed={timeframe === id}
                onClick={() => changeTimeframe(id)}
              >
                {label}
              </ChartButton>
            ))}
          </div>

          {/* PROFESSIONAL TOOLBAR */}

          <div
            className="flex flex-wrap items-center gap-2 border-b p-3"
            style={{ borderColor: colors.border }}
          >
            {CHART_TYPES.map((item) => (
              <ChartButton
                key={item.id}
                label={`${item.label} chart`}
                active={chartType === item.id}
                aria-pressed={chartType === item.id}
                onClick={() => {
                  setChartType(item.id);
                  void feedback("click");
                }}
              >
                {item.label}
              </ChartButton>
            ))}

            <ChartButton
              icon={Settings2}
              label="Technical indicators"
              active={indicatorPanelOpen}
              aria-expanded={indicatorPanelOpen}
              onClick={() => {
                setIndicatorPanelOpen((value) => !value);
                void feedback("click");
              }}
            >
              Indicators
            </ChartButton>

            <ChartButton
              icon={BarChart3}
              label="Toggle volume"
              active={showVolume && Boolean(availability?.volume)}
              disabled={!availability?.volume}
              onClick={() => {
                setShowVolume(!showVolume);
                void feedback("click");
              }}
            />

            <ChartButton
              icon={Grid3X3}
              label="Toggle chart grid"
              active={showGrid}
              onClick={() => {
                setShowGrid(!showGrid);
                void feedback("click");
              }}
            />

            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <ChartButton
                icon={ZoomIn}
                label="Zoom in"
                disabled={!chartValid}
                onClick={() => zoomChart("in")}
              />

              <ChartButton
                icon={ZoomOut}
                label="Zoom out"
                disabled={!chartValid}
                onClick={() => zoomChart("out")}
              />

              <ChartButton
                icon={RotateCcw}
                label="Reset chart view"
                disabled={!chartValid}
                onClick={resetChartView}
              />

              <ChartButton
                icon={fullscreen ? Minimize : Maximize}
                label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
                disabled={!fullscreenSupported}
                onClick={toggleFullscreen}
              />
            </div>
          </div>
        </>
      )}

      {/* TECHNICAL INDICATOR SETTINGS */}

      {indicatorPanelOpen && (
        <div
          className="space-y-4 border-b p-4"
          style={{
            borderColor: colors.border,
            background: colors.surface,
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">
                Technical Indicators
              </h3>

              <p className="app-muted mt-1 text-xs">
                Calculated from historical provider candles.
              </p>
            </div>

            <ChartButton
              icon={X}
              label="Close indicators"
              onClick={() => setIndicatorPanelOpen(false)}
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {INDICATORS.map(([id, label, description]) => {
              const available = Boolean(availability?.[id]);
              const active = available && indicators[id];

              return (
                <button
                  key={id}
                  type="button"
                  disabled={!available}
                  aria-pressed={active}
                  onClick={() => {
                    setIndicators((previous) => ({
                      ...previous,
                      [id]: !previous[id],
                    }));

                    void feedback("click");
                  }}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3 text-left disabled:opacity-40"
                  style={{
                    borderColor: active
                      ? colors.gold
                      : colors.border,
                    background: colors.background,
                  }}
                >
                  <div>
                    <p className="text-xs font-semibold">{label}</p>

                    <p className="app-muted mt-1 text-[10px]">
                      {available
                        ? description
                        : "Insufficient candle history"}
                    </p>
                  </div>

                  {active
                    ? <Check size={17} color={colors.gold} />
                    : <Activity size={16} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* OHLC INFORMATION PANEL */}

      {showStatistics && currentCandle && (
        <div
          className="grid grid-cols-3 gap-4 border-b px-4 py-4 sm:grid-cols-6"
          style={{ borderColor: colors.border }}
        >
          <ChartInfo
            label="Open"
            value={formatPrice(currentCandle.open)}
          />

          <ChartInfo
            label="High"
            value={formatPrice(currentCandle.high)}
          />

          <ChartInfo
            label="Low"
            value={formatPrice(currentCandle.low)}
          />

          <ChartInfo
            label="Close"
            value={formatPrice(currentCandle.close)}
            color={changeColor}
          />

          <ChartInfo
            label="Change"
            value={
              candleChange === null
                ? "—"
                : `${candleChange >= 0 ? "+" : ""}${candleChange.toFixed(2)}%`
            }
            color={changeColor}
          />

          <ChartInfo
            label="Volume"
            value={
              validNumber(currentCandle.volume)
                ? currentCandle.volume.toLocaleString()
                : "—"
            }
          />
        </div>
      )}

      {/* CANDLE TIMESTAMP */}

      {currentCandle && (
        <div className="app-muted flex items-center gap-2 px-4 py-2 text-[10px]">
          <Clock3 size={13} />

          {new Date(currentCandle.time * 1000).toISOString()}

          {" · "}

          {hoveredCandle ? "Selected candle" : "Latest returned candle"}
        </div>
      )}

      {/* INDICATOR LEGEND */}

      {activeIndicators.length > 0 && (
        <div className="flex flex-wrap gap-4 px-4 py-2">
          {activeIndicators.map(([id, label]) => (
            <span
              key={id}
              className="flex items-center gap-2 text-[11px]"
            >
              <span
                className="size-2 rounded-full"
                style={{
                  background: colors[id] || colors.gold,
                }}
              />

              {label}
            </span>
          ))}
        </div>
      )}

      {/* PROFESSIONAL CHART CANVAS */}

      <div
        className="relative min-w-0"
        style={{
          flex: fullscreen ? "1 0 auto" : undefined,
        }}
      >
        <div
          ref={containerRef}
          className="w-full min-w-0"
          aria-label="Interactive historical price chart"
          style={{
            height: fullscreen
              ? `max(${chartHeight}px, 55vh)`
              : `${chartHeight}px`,
          }}
        />

        {!chartValid && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center"
            style={{ background: colors.background }}
          >
            {requesting || context.chartLoading ? (
              <LoaderCircle size={34} color={colors.gold} />
            ) : (
              <ChartCandlestick size={38} color={colors.gold} />
            )}

            <h3 className="text-sm font-semibold">
              {restricted
                ? "Private market access required"
                : requesting || context.chartLoading
                  ? "Loading historical candles"
                  : renderError
                    ? "Chart initialization failed"
                    : "Historical chart unavailable"}
            </h3>

            <p className="app-muted max-w-xs text-xs leading-relaxed">
              {restricted
                ? "Only authorized private testers can access provider data."
                : renderError
                  ? renderError
                  : "Select a timeframe and load actual historical candles from Twelve Data."}
            </p>

            {renderError ? (
              <ChartButton
                icon={RotateCcw}
                label="Retry chart rendering"
                onClick={() => setRetryKey((value) => value + 1)}
              >
                Retry rendering
              </ChartButton>
            ) : (
              <ChartButton
                icon={RefreshCw}
                label="Load chart data"
                disabled={!canLoad}
                onClick={loadChart}
              >
                Load chart data
              </ChartButton>
            )}
          </div>
        )}
      </div>

      {/* REQUEST STATUS */}

      {(requestNotice || fullscreenError || context.chartError) && (
        <div
          role="status"
          className="flex items-start gap-2 border-t px-4 py-3 text-xs"
          style={{ borderColor: colors.border }}
        >
          <AlertCircle
            size={16}
            color={colors.gold}
            className="shrink-0"
          />

          <span className="app-muted">
            {fullscreenError || requestNotice || context.chartError}
          </span>
        </div>
      )}

      {/* CHART STATUS FOOTER */}

      <div
        className="space-y-3 border-t p-4"
        style={{ borderColor: colors.border }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="app-muted text-[10px]">
            SPL Tradex Pro · Professional Charts
          </span>

          <span className="app-muted text-[10px]">
            {candles.length} candles · {timeframe} · UTC
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px]">
          <Clock3 size={13} color={colors.gold} />

          <span className="app-muted">
            Provider fetch: {
              candles.length
                ? formatDate(historicalData?.fetchedAt)
                : "Unavailable"
            }
          </span>
        </div>

        <div className="flex items-start gap-2">
          <ShieldCheck
            size={16}
            color={colors.gold}
            className="shrink-0"
          />

          <p className="app-muted text-[11px] leading-relaxed">
            Historical provider data for authorized private testing.
            Candles may be cached or delayed. The latest candle may
            be incomplete. Continuous streaming and real-money
            trading are disabled. No artificial candles are generated.
          </p>
        </div>
      </div>
    </section>
  );
}

// END — SPL TRADEX PRO
// ULTRA PREMIUM PROFESSIONAL MARKET CHART V2.0
