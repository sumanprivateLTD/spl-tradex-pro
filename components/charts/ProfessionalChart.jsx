
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED PROFESSIONAL CHART COMPONENT
// VERSION 1.0
// ==========================================

import {
  useCallback,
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
  Check,
  X,
} from "lucide-react";

import {
  useAppPreferences,
  useAppChartPreferences,
} from "@/context/AppPreferencesContext";

import {
  useMarket,
} from "@/context/MarketContext";

import {
  prepareMarketChart,
  getChartTheme,
  getMarketPrecision,
} from "@/lib/chart-engine";

import {
  formatAssetPrice,
} from "@/lib/market-engine";

// ==========================================
// 01. CHART TYPE CONFIGURATION
// ==========================================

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

// ==========================================
// 02. INDICATOR CONFIGURATION
// ==========================================

const INDICATORS = [
  {
    id: "sma",
    label: "SMA",
    description: "Simple Moving Average (20)",
  },
  {
    id: "ema",
    label: "EMA",
    description: "Exponential Moving Average (20)",
  },
  {
    id: "bollinger",
    label: "Bollinger Bands",
    description: "Volatility bands (20, 2)",
  },
  {
    id: "rsi",
    label: "RSI",
    description: "Relative Strength Index (14)",
  },
  {
    id: "macd",
    label: "MACD",
    description: "Momentum indicator (12, 26, 9)",
  },
  {
    id: "atr",
    label: "ATR",
    description: "Average True Range (14)",
  },
];

const DEFAULT_INDICATORS = {
  sma: false,
  ema: false,
  bollinger: false,
  rsi: false,
  macd: false,
  atr: false,
};

// ==========================================
// 03. REUSABLE TOOLBAR BUTTON
// ==========================================

function ChartButton({
  icon: Icon,
  children,
  active = false,
  disabled = false,
  label,
  onClick,
  className = "",
  ...props
}) {
  return (
    <button
      {...props}
      type="button"
      disabled={disabled}
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`
        inline-flex min-h-10 items-center
        justify-center gap-2 rounded-xl
        border px-3 py-2 text-xs
        font-semibold transition-colors
        disabled:cursor-not-allowed
        disabled:opacity-40
        focus-visible:outline-2
        focus-visible:outline-offset-2
        ${className}
      `}
      style={{
        borderColor: active
          ? "var(--app-accent)"
          : "var(--app-border)",

        color: active
          ? "var(--app-accent)"
          : "var(--app-text)",

        background: active
          ? "color-mix(in srgb, var(--app-accent) 12%, transparent)"
          : "var(--app-surface)",
      }}
    >
      {Icon && (
        <Icon
          size={16}
          aria-hidden="true"
        />
      )}

      {children}
    </button>
  );
}

// ==========================================
// 04. CHART INFORMATION ITEM
// ==========================================

function ChartInfo({
  label,
  value,
  color,
}) {
  return (
    <div className="min-w-0">
      <div className="app-muted text-[10px] uppercase tracking-wider">
        {label}
      </div>

      <div
        className="mt-1 text-xs font-semibold tabular-nums"
        style={{ color }}
      >
        {value ?? "—"}
      </div>
    </div>
  );
}

// ==========================================
// 05. INDICATOR LEGEND
// ==========================================

function IndicatorLegend({
  label,
  color,
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px]">
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: color }}
      />

      <span className="app-muted">
        {label}
      </span>
    </span>
  );
}

// ==========================================
// 06. MAIN PROFESSIONAL CHART
// ==========================================

export default function ProfessionalChart({
  market: suppliedMarket = null,
  marketId = null,
  height = 380,
  className = "",
  showHeader = true,
  showToolbar = true,
  showStatistics = true,
}) {
  const {
    preferences,
    feedback,
  } = useAppPreferences();

  const {
    chartType,
    showVolume,
    showGrid,
    setChartType,
    setShowVolume,
    setShowGrid,
  } = useAppChartPreferences();

  const {
    selectedMarket,
    getMarket,
  } = useMarket();

  // ========================================
  // 07. MARKET RESOLUTION
  // ========================================

  const market = useMemo(() => {
    if (suppliedMarket) {
      return suppliedMarket;
    }

    if (marketId) {
      return getMarket(marketId);
    }

    return selectedMarket;
  }, [
    suppliedMarket,
    marketId,
    getMarket,
    selectedMarket,
  ]);

  const theme = preferences.theme;

  const colors = useMemo(
    () => getChartTheme(theme),
    [theme]
  );

  const baseHeight = Number.isFinite(
    Number(height)
  )
    ? Math.min(
        1000,
        Math.max(240, Number(height))
      )
    : 380;

  // ========================================
  // 08. COMPONENT STATE
  // ========================================

  const [indicators, setIndicators] =
    useState({ ...DEFAULT_INDICATORS });

  const [
    indicatorPanelOpen,
    setIndicatorPanelOpen,
  ] = useState(false);

  const [fullscreen, setFullscreen] =
    useState(false);

  const [
    fullscreenSupported,
    setFullscreenSupported,
  ] = useState(false);

  const [
    fullscreenError,
    setFullscreenError,
  ] = useState(null);

  const [chartError, setChartError] =
    useState(null);

  const [hoveredCandle, setHoveredCandle] =
    useState(null);

  const [retryKey, setRetryKey] =
    useState(0);

  // ========================================
  // 09. CHART REFERENCES
  // ========================================

  const wrapperRef = useRef(null);
  const containerRef = useRef(null);

  const chartRef = useRef(null);
  const mainSeriesRef = useRef(null);

  const visibleRangeRef = useRef(null);
  const previousMarketRef = useRef(null);

  // ========================================
  // 10. CHART PREPARATION
  // ========================================

  const prepared = useMemo(() => {
    if (!market) return null;

    return prepareMarketChart(
      market,
      {
        chartType,
        theme,
        showGrid,
        height: baseHeight,
      }
    );
  }, [
    market,
    chartType,
    theme,
    showGrid,
    baseHeight,
  ]);

  const availability =
    prepared?.availability;

  const activeIndicators = useMemo(
    () =>
      INDICATORS.filter(
        (item) =>
          indicators[item.id] &&
          availability?.[item.id]
      ),
    [indicators, availability]
  );

  const lowerPaneCount =
    activeIndicators.filter(
      (item) =>
        ["rsi", "macd", "atr"].includes(
          item.id
        )
    ).length;

  const chartHeight =
    baseHeight + lowerPaneCount * 115;

  // ========================================
  // 11. FULLSCREEN CAPABILITY
  // ========================================

  useEffect(() => {
    setFullscreenSupported(
      Boolean(
        document.fullscreenEnabled &&
        wrapperRef.current?.requestFullscreen
      )
    );

    function handleFullscreenChange() {
      setFullscreen(
        document.fullscreenElement ===
          wrapperRef.current
      );
    }

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  // ========================================
  // 12. CHART LIFECYCLE
  // ========================================

  useEffect(() => {
    const container = containerRef.current;

    if (
      !container ||
      !prepared?.valid
    ) {
      return;
    }

    let chart = null;

    let crosshairHandler = null;
    let rangeHandler = null;

    setChartError(null);
    setHoveredCandle(null);

    const marketKey =
      market?.id ??
      market?.pair ??
      "unknown";

    if (
      previousMarketRef.current !== marketKey
    ) {
      visibleRangeRef.current = null;

      previousMarketRef.current =
        marketKey;
    }

    try {
      // ====================================
      // 13. CREATE LIGHTWEIGHT CHART
      // ====================================

      chart = createChart(
        container,
        {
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
        }
      );

      chartRef.current = chart;

      const selectedType =
        CHART_TYPES.find(
          (item) =>
            item.id === chartType
        ) ?? CHART_TYPES[0];

      // ====================================
      // 14. PRIMARY PRICE SERIES
      // ====================================

      const mainSeries = chart.addSeries(
        selectedType.series,
        prepared.seriesOptions,
        0
      );

      mainSeriesRef.current =
        mainSeries;

      mainSeries.setData(
        prepared.priceSeries
      );

      // ====================================
      // 15. VOLUME HISTOGRAM
      // ====================================

      if (
        showVolume &&
        availability?.volume
      ) {
        const volumeSeries =
          chart.addSeries(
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

        volumeSeries.setData(
          prepared.volumeSeries
        );

        volumeSeries
          .priceScale()
          .applyOptions({
            scaleMargins: {
              top: 0.82,
              bottom: 0,
            },
          });
      }

      // ====================================
      // 16. INDICATOR LINE HELPER
      // ====================================

      function addIndicatorLine({
        data,
        color,
        title,
        pane = 0,
        lineWidth = 1,
        priceFormat,
      }) {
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
              priceFormat ??
              prepared.seriesOptions.priceFormat,
          },
          pane
        );

        series.setData(data);

        return series;
      }

      // ====================================
      // 17. SMA OVERLAY
      // ====================================

      if (
        indicators.sma &&
        availability?.sma
      ) {
        addIndicatorLine({
          data: prepared.indicators.sma,
          color: colors.sma,
          title: "SMA 20",
          lineWidth: 2,
        });
      }

      // ====================================
      // 18. EMA OVERLAY
      // ====================================

      if (
        indicators.ema &&
        availability?.ema
      ) {
        addIndicatorLine({
          data: prepared.indicators.ema,
          color: colors.ema,
          title: "EMA 20",
          lineWidth: 2,
        });
      }

      // ====================================
      // 19. BOLLINGER BANDS
      // ====================================

      if (
        indicators.bollinger &&
        availability?.bollinger
      ) {
        const bands =
          prepared.indicators.bollinger;

        addIndicatorLine({
          data: bands.upper,
          color: colors.bollinger,
          title: "BB Upper",
        });

        addIndicatorLine({
          data: bands.middle,
          color: colors.bollinger,
          title: "BB Middle",
        });

        addIndicatorLine({
          data: bands.lower,
          color: colors.bollinger,
          title: "BB Lower",
        });
      }

      let nextPane = 1;

      // ====================================
      // 20. RSI INDICATOR PANE
      // ====================================

      if (
        indicators.rsi &&
        availability?.rsi
      ) {
        const rsiSeries =
          addIndicatorLine({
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

        rsiSeries.applyOptions({
          autoscaleInfoProvider: () => ({
            priceRange: {
              minValue: 0,
              maxValue: 100,
            },
          }),
        });

        for (const level of [30, 70]) {
          rsiSeries.createPriceLine({
            price: level,
            color: colors.text,
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: String(level),
          });
        }
      }

      // ====================================
      // 21. MACD INDICATOR PANE
      // ====================================

      if (
        indicators.macd &&
        availability?.macd
      ) {
        const pane = nextPane++;

        const macd =
          prepared.indicators.macd;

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

          const histogram =
            chart.addSeries(
              HistogramSeries,
              {
                title: "MACD Histogram",
                priceLineVisible: false,
                lastValueVisible: false,

                priceFormat:
                  prepared.seriesOptions.priceFormat,
              },
              pane
            );

          histogram.setData(
            macd.histogram
          );
        }
      }

      // ====================================
      // 22. ATR INDICATOR PANE
      // ====================================

      if (
        indicators.atr &&
        availability?.atr
      ) {
        addIndicatorLine({
          data: prepared.indicators.atr,
          color: colors.atr,
          title: "ATR 14",
          pane: nextPane++,
          lineWidth: 2,
        });
      }

      // ====================================
      // 23. PANE HEIGHT DISTRIBUTION
      // ====================================

      const panes = chart.panes();

      panes.forEach((pane, index) => {
        pane.setStretchFactor(
          index === 0 ? 3 : 1
        );
      });

      // ====================================
      // 24. CROSSHAIR DATA LOOKUP
      // ====================================

      const candleMap = new Map(
        prepared.candles.map(
          (candle) => [
            candle.time,
            candle,
          ]
        )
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
          candleMap.get(param.time) ??
          null
        );
      };

      chart.subscribeCrosshairMove(
        crosshairHandler
      );

      // ====================================
      // 25. RESTORE CHART VIEW
      // ====================================

      if (visibleRangeRef.current) {
        chart
          .timeScale()
          .setVisibleLogicalRange(
            visibleRangeRef.current
          );
      } else {
        chart.timeScale().fitContent();
      }

      rangeHandler = (range) => {
        if (
          range &&
          Number.isFinite(range.from) &&
          Number.isFinite(range.to)
        ) {
          visibleRangeRef.current = range;
        }
      };

      chart
        .timeScale()
        .subscribeVisibleLogicalRangeChange(
          rangeHandler
        );

    } catch (error) {
      console.error(
        "SPL chart initialization failed:",
        error
      );

      if (chart) {
        chart.remove();
        chart = null;
      }

      chartRef.current = null;
      mainSeriesRef.current = null;

      setChartError(
        "Unable to initialize the chart."
      );
    }

    // ======================================
    // 26. RESOURCE CLEANUP
    // ======================================

    return () => {
      if (chart) {
        if (crosshairHandler) {
          chart.unsubscribeCrosshairMove(
            crosshairHandler
          );
        }

        if (rangeHandler) {
          chart
            .timeScale()
            .unsubscribeVisibleLogicalRangeChange(
              rangeHandler
            );
        }

        chart.remove();
      }

      chartRef.current = null;
      mainSeriesRef.current = null;
    };
  }, [
    prepared,
    market?.id,
    market?.pair,
    chartType,
    colors,
    indicators,
    showVolume,
    availability,
    retryKey,
  ]);

  // ========================================
  // 27. CHART TYPE CONTROLLER
  // ========================================

  const changeChartType = useCallback(
    (type) => {
      if (type === chartType) return;

      void feedback("click");

      setChartType(type);
    },
    [
      chartType,
      feedback,
      setChartType,
    ]
  );

  // ========================================
  // 28. INDICATOR CONTROLLER
  // ========================================

  const toggleIndicator = useCallback(
    (id) => {
      if (!availability?.[id]) return;

      void feedback("click");

      setIndicators((previous) => ({
        ...previous,
        [id]: !previous[id],
      }));
    },
    [availability, feedback]
  );

  // ========================================
  // 29. ZOOM CONTROLLER
  // ========================================

  const zoomChart = useCallback(
    (direction) => {
      const chart = chartRef.current;

      if (!chart) return;

      const scale = chart.timeScale();

      const range =
        scale.getVisibleLogicalRange();

      if (!range) return;

      const width =
        range.to - range.from;

      if (width <= 0) return;

      const multiplier =
        direction === "in"
          ? 0.8
          : 1.25;

      const maximumWidth = Math.max(
        5,
        (prepared?.candles.length ?? 24) * 2
      );

      const nextWidth = Math.min(
        maximumWidth,
        Math.max(
          5,
          width * multiplier
        )
      );

      const center =
        (range.from + range.to) / 2;

      scale.setVisibleLogicalRange({
        from: center - nextWidth / 2,
        to: center + nextWidth / 2,
      });

      void feedback("click");
    },
    [feedback, prepared]
  );

  // ========================================
  // 30. RESET CHART VIEW
  // ========================================

  const resetChartView = useCallback(
    () => {
      const chart = chartRef.current;

      if (!chart) return;

      visibleRangeRef.current = null;

      chart.timeScale().fitContent();

      chart
        .priceScale("right")
        .applyOptions({
          autoScale: true,
        });

      void feedback("click");
    },
    [feedback]
  );

  // ========================================
  // 31. FULLSCREEN CONTROLLER
  // ========================================

  const toggleFullscreen = useCallback(
    async () => {
      const element = wrapperRef.current;

      if (!element) return;

      setFullscreenError(null);

      void feedback("click");

      try {
        if (
          document.fullscreenElement ===
          element
        ) {
          await document.exitFullscreen();
          return;
        }

        if (!element.requestFullscreen) {
          throw new Error(
            "Fullscreen unavailable."
          );
        }

        await element.requestFullscreen();

      } catch {
        setFullscreenError(
          "Fullscreen is unavailable in this browser."
        );
      }
    },
    [feedback]
  );

  // ========================================
  // 32. ACTIVE OHLC INFORMATION
  // ========================================

  const currentCandle =
    hoveredCandle ??
    prepared?.candles.at(-1) ??
    null;

  const formatPrice = (value) =>
    formatAssetPrice(market, value);

  const precision =
    getMarketPrecision(market);

  const candleChange =
    currentCandle &&
    currentCandle.open > 0
      ? (
          (
            currentCandle.close -
            currentCandle.open
          ) /
          currentCandle.open
        ) * 100
      : null;

  const changeColor =
    candleChange === null
      ? colors.text
      : candleChange >= 0
        ? colors.up
        : colors.down;

  // ========================================
  // 33. COMPONENT RENDER
  // ========================================

  return (
    <section
      ref={wrapperRef}
      aria-label="Professional financial chart"
      className={`
        premium-card min-w-0
        overflow-hidden
        ${fullscreen
          ? "flex h-full w-full flex-col overflow-y-auto rounded-none"
          : ""}
        ${className}
      `}
      style={{
        background: colors.background,
      }}
    >
      {/* ==================================
          34. MARKET HEADER
          ================================== */}

      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"
          style={{
            borderColor: colors.border,
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-bold"
              style={{
                color: colors.gold,
                background:
                  `${colors.gold}18`,
              }}
            >
              {market?.icon ?? (
                <ChartCandlestick size={22} />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="text-base font-bold">
                {market?.pair ??
                  "Select a market"}
              </h2>

              <p className="app-muted text-xs">
                {market?.name ??
                  "Professional chart"}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div
              className="text-xl font-bold tabular-nums"
              style={{
                color: colors.gold,
              }}
            >
              {formatPrice(market?.price)}
            </div>

            <div className="app-muted text-[10px] uppercase tracking-widest">
              {prepared?.synthetic
                ? "Sample data"
                : "Unverified data"}
            </div>
          </div>
        </div>
      )}

      {/* ==================================
          35. CHART TOOLBAR
          ================================== */}

      {showToolbar && (
        <div
          className="flex flex-wrap items-center gap-2 border-b p-3"
          style={{
            borderColor: colors.border,
          }}
        >
          <div
            role="group"
            aria-label="Chart type"
            className="flex flex-wrap gap-1.5"
          >
            {CHART_TYPES.map((item) => (
              <ChartButton
                key={item.id}
                active={
                  chartType === item.id
                }
                aria-pressed={
                  chartType === item.id
                }
                label={`${item.label} chart`}
                onClick={() =>
                  changeChartType(item.id)
                }
              >
                {item.label}
              </ChartButton>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <ChartButton
              icon={Settings2}
              active={indicatorPanelOpen}
              aria-expanded={indicatorPanelOpen}
              label="Technical indicators"
              onClick={() => {
                void feedback("click");

                setIndicatorPanelOpen(
                  (previous) => !previous
                );
              }}
            >
              Indicators
            </ChartButton>

            <ChartButton
              icon={BarChart3}
              active={
                showVolume &&
                availability?.volume
              }
              disabled={!availability?.volume}
              aria-pressed={
                showVolume &&
                Boolean(availability?.volume)
              }
              label={
                availability?.volume
                  ? "Toggle volume"
                  : "Volume data unavailable"
              }
              onClick={() => {
                void feedback("click");

                setShowVolume(!showVolume);
              }}
            />

            <ChartButton
              icon={Grid3X3}
              active={showGrid}
              aria-pressed={showGrid}
              label="Toggle chart grid"
              onClick={() => {
                void feedback("click");

                setShowGrid(!showGrid);
              }}
            />
          </div>

          <div className="flex flex-wrap gap-1.5 sm:ml-auto">
            <ChartButton
              icon={ZoomIn}
              disabled={!prepared?.valid || Boolean(chartError)}
              label="Zoom in"
              onClick={() =>
                zoomChart("in")
              }
            />

            <ChartButton
              icon={ZoomOut}
              disabled={!prepared?.valid || Boolean(chartError)}
              label="Zoom out"
              onClick={() =>
                zoomChart("out")
              }
            />

            <ChartButton
              icon={RotateCcw}
              disabled={!prepared?.valid || Boolean(chartError)}
              label="Reset chart view"
              onClick={resetChartView}
            />

            <ChartButton
              icon={
                fullscreen
                  ? Minimize
                  : Maximize
              }
              disabled={!fullscreenSupported}
              label={
                fullscreen
                  ? "Exit fullscreen"
                  : "Enter fullscreen"
              }
              onClick={toggleFullscreen}
            />
          </div>
        </div>
      )}

      {/* ==================================
          36. INDICATOR SETTINGS PANEL
          ================================== */}

      {indicatorPanelOpen && (
        <div
          className="border-b p-4"
          style={{
            borderColor: colors.border,
            background: colors.surface,
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">
                Technical indicators
              </h3>

              <p className="app-muted text-xs">
                Select available indicators
              </p>
            </div>

            <ChartButton
              icon={X}
              label="Close indicators"
              onClick={() =>
                setIndicatorPanelOpen(false)
              }
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {INDICATORS.map((item) => {
              const available =
                availability?.[item.id];

              const active =
                indicators[item.id] &&
                available;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!available}
                  aria-pressed={Boolean(active)}
                  onClick={() =>
                    toggleIndicator(item.id)
                  }
                  className="flex items-center justify-between gap-3 rounded-xl border p-3 text-left disabled:opacity-40"
                  style={{
                    borderColor: active
                      ? colors.gold
                      : colors.border,

                    background: active
                      ? `${colors.gold}12`
                      : colors.background,
                  }}
                >
                  <div>
                    <div className="text-xs font-bold">
                      {item.label}
                    </div>

                    <div className="app-muted mt-1 text-[10px]">
                      {available
                        ? item.description
                        : "Insufficient candle history"}
                    </div>
                  </div>

                  {active ? (
                    <Check
                      size={17}
                      color={colors.gold}
                    />
                  ) : (
                    <Activity
                      size={16}
                      color={colors.text}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================================
          37. OHLC STATISTICS
          ================================== */}

      {showStatistics && currentCandle && (
        <div
          className="grid grid-cols-3 gap-3 border-b px-4 py-3 sm:grid-cols-6"
          style={{
            borderColor: colors.border,
          }}
        >
          <ChartInfo
            label="Open"
            value={formatPrice(
              currentCandle.open
            )}
          />

          <ChartInfo
            label="High"
            value={formatPrice(
              currentCandle.high
            )}
          />

          <ChartInfo
            label="Low"
            value={formatPrice(
              currentCandle.low
            )}
          />

          <ChartInfo
            label="Close"
            value={formatPrice(
              currentCandle.close
            )}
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
              currentCandle.volume === null
                ? "—"
                : currentCandle.volume
                    .toLocaleString("en-US", {
                      maximumFractionDigits: 2,
                    })
            }
          />
        </div>
      )}

      {/* ==================================
          38. ACTIVE INDICATOR LEGEND
          ================================== */}

      {activeIndicators.length > 0 && (
        <div className="flex flex-wrap gap-3 px-4 py-2">
          {activeIndicators.map(
            (item) => (
              <IndicatorLegend
                key={item.id}
                label={item.label}
                color={
                  colors[item.id] ??
                  colors.gold
                }
              />
            )
          )}
        </div>
      )}

      {/* ==================================
          39. CHART CANVAS
          ================================== */}

      <div
        className="relative min-w-0"
        style={{
          flex: fullscreen ? "1 0 auto" : undefined,
        }}
      >
        <div
          ref={containerRef}
          className="w-full min-w-0"
          aria-label="Interactive price chart"
          style={{
            height: fullscreen
              ? `max(${chartHeight}px, 55vh)`
              : `${chartHeight}px`,
          }}
        />

        {(!prepared?.valid || chartError) && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
            style={{
              background: colors.background,
            }}
          >
            <AlertCircle
              size={32}
              color={colors.gold}
            />

            <h3 className="text-sm font-bold">
              {chartError ??
                "Chart data unavailable"}
            </h3>

            <p className="app-muted max-w-xs text-xs">
              {chartError
                ? "Try initializing the chart again."
                : "Valid OHLC data is required to display this market."}
            </p>

            {chartError && (
              <ChartButton
                icon={RotateCcw}
                label="Retry chart"
                onClick={() => {
                  void feedback("click");

                  setRetryKey(
                    (previous) => previous + 1
                  );
                }}
              >
                Retry chart
              </ChartButton>
            )}
          </div>
        )}
      </div>

      {/* ==================================
          40. CHART STATUS FOOTER
          ================================== */}

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3"
        style={{
          borderColor: colors.border,
        }}
      >
        <span className="app-muted text-[10px]">
          SPL Tradex Pro · Professional Charts
        </span>

        <span className="app-muted text-[10px]">
          {prepared?.candles.length ?? 0}
          {" candles · "}
          {precision}
          {" decimals"}
        </span>
      </div>

      {/* ==================================
          41. DATA DISCLOSURE
          ================================== */}

      {prepared?.synthetic && (
        <div
          className="flex items-start gap-2 border-t px-4 py-3"
          style={{
            borderColor: colors.border,
          }}
        >
          <AlertCircle
            size={14}
            color={colors.gold}
            className="mt-0.5 shrink-0"
          />

          <p className="app-muted text-[11px] leading-relaxed">
            Illustrative market data and
            synthetic candles. Prices,
            indicators and volume are not
            live market observations.
            Historical timeframe selection
            requires a connected data provider.
          </p>
        </div>
      )}

      {fullscreenError && (
        <p
          role="status"
          className="px-4 pb-3 text-xs"
          style={{
            color: colors.down,
          }}
        >
          {fullscreenError}
        </p>
      )}
    </section>
  );
}

// ==========================================
// END — SPL TRADEX PRO
// PROFESSIONAL CHART COMPONENT V1
// ==========================================
