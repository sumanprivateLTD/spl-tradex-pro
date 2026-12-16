
"use client";

// SPL TRADEX PRO
// ADVANCED GLOBAL LIVE MARKET CONTEXT V2.0

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";

import {
  MARKET_CONFIG,
  DEFAULT_WATCHLIST,
  getAllMarkets,
  getMarketById,
  getMarketByPair,
  formatAssetPrice,
  normalizeWatchlist,
  readWatchlist,
  saveWatchlist,
  searchMarkets,
  sortMarkets,
} from "@/lib/market-engine";

import { useAuth } from "@/context/AuthContext";
import { useAppPreferences } from "@/context/AppPreferencesContext";

const MarketContext = createContext(null);

const CONFIG = Object.freeze({
  version: "2.0.0",
  provider: "Twelve Data",
  quotesEndpoint: "/api/markets/quotes",
  candlesEndpoint: "/api/markets/candles",
  refreshIntervalMs: 15 * 60 * 1000,
  chartCacheMs: 30 * 60 * 1000,
  requestTimeoutMs: 20000,
  minimumRequestGapMs: 60000,
  maxMarketsPerRequest: 4,
  streamingEnabled: false,
  realTradingEnabled: false,
});

const STORAGE = {
  selectedAsset: "spl_tradex_pro_selected_market_v1",
  filters: "spl_tradex_pro_market_filters_v1",
};

const DEFAULT_FILTERS = {
  category: "all",
  query: "",
  sortBy: "default",
  direction: "all",
  favoritesOnly: false,
};

const SUPPORTED_IDS = new Set([
  "btc-usd", "eth-usd", "sol-usd",
  "bnb-usd", "xrp-usd", "ada-usd",
  "doge-usd", "avax-usd", "ltc-usd",
  "eur-usd", "gbp-usd", "usd-jpy",
  "aud-usd", "usd-cad", "usd-chf",
  "nzd-usd", "eur-gbp",
]);

const TIMEFRAMES = new Set([
  "1m", "5m", "15m", "30m",
  "1h", "4h", "1d", "1w", "1M",
]);

const DEFAULT_QUOTES = [
  "btc-usd", "eth-usd", "eur-usd", "gbp-usd",
];

const CATALOG = getAllMarkets().map((market) => ({
  id: market.id,
  symbol: market.symbol,
  name: market.name,
  pair: market.pair,
  base: market.base,
  quote: market.quote,
  currency: market.currency,
  category: market.category,
  icon: market.icon,

  price: null,
  open: null,
  high: null,
  low: null,
  changeAmount: null,
  changePercent: null,
  direction: "unknown",
  volume: null,

  values: [],
  candles: [],

  source: "unavailable",
  status: "unavailable",
  synthetic: false,
  isLive: false,
  tradable: false,
  updatedAt: null,

  providerSupported: SUPPORTED_IDS.has(market.id),
}));

const CATALOG_MAP = new Map(
  CATALOG.map((market) => [market.id, market])
);

function readStorage(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function normalizeFilters(input = {}) {
  const source = input || {};

  return {
    category: ["all", "crypto", "forex"].includes(source.category)
      ? source.category : "all",

    query: typeof source.query === "string"
      ? source.query.slice(0, MARKET_CONFIG.maximumSearchLength)
      : "",

    sortBy: [
      "default", "gainers", "losers", "name-asc", "name-desc",
    ].includes(source.sortBy) ? source.sortBy : "default",

    direction: [
      "all", "positive", "negative", "neutral",
    ].includes(source.direction) ? source.direction : "all",

    favoritesOnly: source.favoritesOnly === true,
  };
}

function normalizeId(value) {
  const id = String(value || "").trim().toLowerCase();
  return CATALOG_MAP.has(id) ? id : null;
}

function finite(value) {
  return typeof value === "number" &&
    Number.isFinite(value) ? value : null;
}

function normalizeQuote(raw) {
  const base = CATALOG_MAP.get(raw?.id);
  const price = finite(raw?.price);

  if (
    !base ||
    !SUPPORTED_IDS.has(raw.id) ||
    raw.source !== "twelve_data" ||
    raw.synthetic !== false ||
    raw.symbol !== base.pair ||
    raw.currency !== base.quote ||
    price === null ||
    price <= 0
  ) return null;

  const changePercent = finite(raw.changePercent);

  return {
    ...base,
    price,
    open: finite(raw.open),
    high: finite(raw.high),
    low: finite(raw.low),
    previousClose: finite(raw.previousClose),
    changeAmount: finite(raw.changeAmount),
    changePercent,
    volume: finite(raw.volume),

    direction: changePercent === null
      ? "unknown"
      : changePercent > 0
        ? "positive"
        : changePercent < 0
          ? "negative" : "neutral",

    marketOpen: raw.marketOpen ?? null,
    timestamp: finite(raw.timestamp),
    updatedAt: raw.updatedAt || null,
    fetchedAt: raw.fetchedAt || null,
    cached: raw.cached === true,

    provider: CONFIG.provider,
    source: "twelve_data",
    status: "provider_data",
    synthetic: false,
    isLive: false,
    tradable: false,
  };
}

function normalizeCandles(records) {
  if (!Array.isArray(records)) return [];

  const unique = new Map();

  for (const item of records) {
    if (!item || !Number.isSafeInteger(item.time)) continue;

    const { time, open, high, low, close } = item;

    if (
      time <= 0 ||
      time > Date.now() / 1000 + 60 ||
      ![open, high, low, close].every(
        (value) => finite(value) !== null && value > 0
      ) ||
      high < Math.max(open, close, low) ||
      low > Math.min(open, close, high)
    ) continue;

    unique.set(time, {
      time, open, high, low, close,
      volume: finite(item.volume) >= 0
        ? finite(item.volume) : null,
      synthetic: false,
    });
  }

  return [...unique.values()].sort((a, b) => a.time - b.time);
}

async function requestMarketApi(path, params, controller) {
  const query = new URLSearchParams(params);
  const timeout = setTimeout(
    () => controller.abort(),
    CONFIG.requestTimeoutMs
  );

  try {
    const response = await fetch(`${path}?${query}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || data?.success !== true) {
      const error = new Error(
        data?.error?.message || "Market service unavailable."
      );

      error.code = data?.error?.code || "MARKET_REQUEST_FAILED";
      error.status = response.status;
      throw error;
    }

    if (
      data.provider !== CONFIG.provider ||
      data.mode !== "provider_data"
    ) {
      throw new Error("Unexpected market provider response.");
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function buildStatistics(markets, category = "all") {
  const items = markets.filter(
    (market) => category === "all" || market.category === category
  );

  const available = items.filter(
    (market) => finite(market.changePercent) !== null
  );

  const gainers = available.filter(
    (market) => market.changePercent > 0
  ).length;

  const losers = available.filter(
    (market) => market.changePercent < 0
  ).length;

  const count = available.length;

  return {
    total: items.length,
    available: count,
    unavailable: items.length - count,
    gainers,
    losers,
    unchanged: count - gainers - losers,

    averageChange: count
      ? available.reduce((sum, market) => sum + market.changePercent, 0) / count
      : 0,

    cryptoCount: items.filter((m) => m.category === "crypto").length,
    forexCount: items.filter((m) => m.category === "forex").length,

    positivePercentage: count ? gainers / count * 100 : 0,
    negativePercentage: count ? losers / count * 100 : 0,

    source: count ? "twelve_data" : "unavailable",
    partial: count < items.length,
  };
}

function initialConnection(status = "idle") {
  return {
    mode: "provider_data",
    status,
    provider: CONFIG.provider,
    liveConnected: false,
    providerConnected: false,
    tradingEnabled: false,
    streamingEnabled: false,
    totalInstruments: CATALOG.length,
    cryptoInstruments: CATALOG.filter((m) => m.category === "crypto").length,
    forexInstruments: CATALOG.filter((m) => m.category === "forex").length,
    lastLiveUpdate: null,
    message: "Waiting for authorized market data.",
  };
}

export function MarketProvider({ children }) {
  const auth = useAuth();

  const {
    feedback,
    preferences,
  } = useAppPreferences();

  const authorized = Boolean(
    auth.ready &&
    auth.isAuthenticated &&
    auth.hasVerifiedIdentity &&
    auth.canAccessAccount &&
    auth.emailVerified &&
    auth.userId &&
    !auth.requiresMfa &&
    !auth.recoveryMode
  );

  const owner = authorized ? auth.userId : null;

  // Remount private market state on account changes.
  return (
    <MarketWorkspace
      key={owner || "unauthorized"}
      owner={owner}
      feedback={feedback}
      timeframe={preferences.chartTimeframe || "1h"}
    >
      {children}
    </MarketWorkspace>
  );
}

function MarketWorkspace({
  children,
  owner,
  feedback,
  timeframe,
}) {
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState(null);
  const [chartError, setChartError] = useState(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [online, setOnline] = useState(true);

  const [quotes, setQuotes] = useState({});
  const [charts, setCharts] = useState({});
  const [lastRefreshAt, setLastRefreshAt] = useState(null);

  const [connectionStatus, setConnectionStatus] = useState(
    () => initialConnection()
  );

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedMarketId, setSelectedMarketId] = useState("btc-usd");
  const [watchlist, setWatchlist] = useState([...DEFAULT_WATCHLIST]);

  const [automaticRefresh, setAutomaticRefresh] = useState(true);
  const [clock, setClock] = useState(0);

  const mounted = useRef(false);
  const quoteRequest = useRef(null);
  const chartRequest = useRef(null);
  const chartCache = useRef(new Map());
  const watchlistRef = useRef([...DEFAULT_WATCHLIST]);
  const lastQuoteAttempt = useRef(0);
  const lastChartAttempt = useRef(0);
  const blocked = useRef(false);
  const feedbackRef = useRef(feedback);

  useEffect(() => {
    feedbackRef.current = feedback;
  }, [feedback]);

  useEffect(() => {
    mounted.current = true;

    const savedWatchlist = readWatchlist();

    watchlistRef.current = savedWatchlist;
    setWatchlist(savedWatchlist);

    setSelectedMarketId(
      normalizeId(readStorage(STORAGE.selectedAsset, "btc-usd")) || "btc-usd"
    );

    setFilters(
      normalizeFilters(readStorage(STORAGE.filters, DEFAULT_FILTERS))
    );

    setOnline(navigator.onLine);
    setClock(Date.now());
    setReady(true);

    function updateOnline() {
      setOnline(navigator.onLine);
    }

    function syncStorage(event) {
      if (
        event.key === MARKET_CONFIG.watchlistStorageKey ||
        event.key === null
      ) {
        const next = readWatchlist();
        watchlistRef.current = next;
        setWatchlist(next);
      }

      if (event.key === STORAGE.selectedAsset || event.key === null) {
        setSelectedMarketId(
          normalizeId(readStorage(STORAGE.selectedAsset, "btc-usd")) || "btc-usd"
        );
      }

      if (event.key === STORAGE.filters || event.key === null) {
        setFilters(
          normalizeFilters(readStorage(STORAGE.filters, DEFAULT_FILTERS))
        );
      }
    }

    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    window.addEventListener("storage", syncStorage);

    const timer = setInterval(() => setClock(Date.now()), 30000);

    return () => {
      mounted.current = false;
      quoteRequest.current?.abort();
      chartRequest.current?.abort();

      quoteRequest.current = null;
      chartRequest.current = null;

      clearInterval(timer);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("storage", syncStorage);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;

    if (!writeStorage(STORAGE.filters, filters)) {
      setStorageAvailable(false);
    }
  }, [ready, filters]);

  useEffect(() => {
    if (!ready) return;

    if (!writeStorage(STORAGE.selectedAsset, selectedMarketId)) {
      setStorageAvailable(false);
    }
  }, [ready, selectedMarketId]);

  const updateFilters = useCallback((patch = {}) => {
    setFilters((previous) => normalizeFilters({ ...previous, ...patch }));
  }, []);

  const setCategory = useCallback(
    (category) => updateFilters({ category }), [updateFilters]
  );

  const setSearch = useCallback(
    (query) => updateFilters({ query }), [updateFilters]
  );

  const setSortBy = useCallback(
    (sortBy) => updateFilters({ sortBy }), [updateFilters]
  );

  const setDirection = useCallback(
    (direction) => updateFilters({ direction }), [updateFilters]
  );

  const setFavoritesOnly = useCallback(
    (favoritesOnly) => updateFilters({ favoritesOnly }), [updateFilters]
  );

  const resetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const selectMarket = useCallback((id) => {
    const normalized = normalizeId(id);
    if (!normalized) return false;

    setSelectedMarketId(normalized);
    return true;
  }, []);

  const selectMarketByPair = useCallback((pair) => {
    const market = getMarketByPair(pair);
    return market ? selectMarket(market.id) : false;
  }, [selectMarket]);

  // WATCHLIST CONTROLLER

  const updateWatchlist = useCallback((input) => {
    const next = normalizeWatchlist(input);

    watchlistRef.current = next;
    setWatchlist(next);

    const result = saveWatchlist(next);

    if (!result.success) setStorageAvailable(false);

    return result;
  }, []);

  const addToWatchlist = useCallback((id) => {
    if (!ready || !normalizeId(id)) return false;

    const normalized = normalizeId(id);
    const current = watchlistRef.current;

    if (current.includes(normalized)) return true;

    if (current.length >= MARKET_CONFIG.maximumWatchlistSize) {
      return false;
    }

    updateWatchlist([...current, normalized]);
    return true;
  }, [ready, updateWatchlist]);

  const removeFromWatchlist = useCallback((id) => {
    if (!ready) return false;

    updateWatchlist(
      watchlistRef.current.filter((item) => item !== normalizeId(id))
    );

    return true;
  }, [ready, updateWatchlist]);

  const toggleFavorite = useCallback((id) => {
    const normalized = normalizeId(id);
    if (!ready || !normalized) return false;

    if (watchlistRef.current.includes(normalized)) {
      removeFromWatchlist(normalized);
      return false;
    }

    return addToWatchlist(normalized);
  }, [ready, addToWatchlist, removeFromWatchlist]);

  const isFavorite = useCallback(
    (id) => watchlist.includes(normalizeId(id)), [watchlist]
  );

  const clearWatchlist = useCallback(() => {
    if (ready) updateWatchlist([]);
  }, [ready, updateWatchlist]);

  const resetWatchlist = useCallback(() => {
    if (ready) updateWatchlist([...DEFAULT_WATCHLIST]);
  }, [ready, updateWatchlist]);

  // PRIVATE ACCESS FAILURE CONTROLLER

  const handleAccessError = useCallback((failure) => {
    if (![401, 403].includes(failure.status)) return;

    blocked.current = true;

    quoteRequest.current?.abort();
    chartRequest.current?.abort();

    chartCache.current.clear();

    setQuotes({});
    setCharts({});
    setLastRefreshAt(null);
    setAutomaticRefresh(false);
    setConnectionStatus(initialConnection("restricted"));
  }, []);

  // ACTUAL MARKET QUOTE REFRESH

  const refreshMarkets = useCallback(async ({
    playFeedback = true,
    marketIds,
  } = {}) => {
    if (!owner || !ready || !online || blocked.current) {
      return { success: false, reason: "access-unavailable" };
    }

    if (quoteRequest.current) {
      return { success: false, reason: "busy" };
    }

    if (
      Date.now() - lastQuoteAttempt.current <
      CONFIG.minimumRequestGapMs
    ) {
      return { success: false, reason: "cooldown" };
    }

    const requested = Array.isArray(marketIds)
      ? marketIds
      : [selectedMarketId, ...DEFAULT_QUOTES];

    const ids = [...new Set(
      requested.map(normalizeId).filter(
        (id) => id && SUPPORTED_IDS.has(id)
      )
    )].slice(0, CONFIG.maxMarketsPerRequest);

    if (!ids.length) {
      return { success: false, reason: "unsupported-markets" };
    }

    const controller = new AbortController();

    quoteRequest.current = controller;
    lastQuoteAttempt.current = Date.now();

    setRefreshing(true);
    setError(null);

    try {
      const result = await requestMarketApi(
        CONFIG.quotesEndpoint,
        { markets: ids.join(",") },
        controller
      );

      if (
        !mounted.current ||
        controller.signal.aborted ||
        blocked.current
      ) {
        return { success: false, reason: "cancelled" };
      }

      const received = Array.isArray(result.data)
        ? result.data
            .map(normalizeQuote)
            .filter((item) => item && ids.includes(item.id))
        : [];

      if (!received.length) {
        throw new Error("No valid provider prices received.");
      }

      setQuotes((previous) => {
        const next = { ...previous };

        for (const item of received) {
          next[item.id] = item;
        }

        return next;
      });

      const refreshedAt = new Date().toISOString();

      setLastRefreshAt(refreshedAt);
      setClock(Date.now());

      setConnectionStatus({
        ...initialConnection(
          received.length < ids.length ? "partial" : "connected"
        ),
        providerConnected: true,
        lastProviderUpdate: refreshedAt,
        message: "Provider prices connected. Streaming is disabled.",
      });

      if (playFeedback) void feedbackRef.current("success");

      return {
        success: true,
        mode: "provider_data",
        count: received.length,
        partial: received.length < ids.length,
      };
    } catch (failure) {
      if (mounted.current && !blocked.current) {
        handleAccessError(failure);

        setError(failure.message || "Market refresh failed.");

        if (!blocked.current) {
          setConnectionStatus(
            initialConnection(
              failure.status === 429 ? "rate_limited" : "unavailable"
            )
          );
        }

        if (failure.status === 429) {
          setAutomaticRefresh(false);
        }

        if (playFeedback) void feedbackRef.current("error");
      }

      return {
        success: false,
        reason: failure.code || "refresh-failed",
      };
    } finally {
      if (quoteRequest.current === controller) {
        quoteRequest.current = null;
        if (mounted.current) setRefreshing(false);
      }
    }
  }, [
    owner, ready, online, selectedMarketId, handleAccessError,
  ]);

  // ACTUAL HISTORICAL CANDLE FETCHING

  const refreshChart = useCallback(async (
    marketId = selectedMarketId,
    interval = timeframe,
    limit = 100
  ) => {
    const id = normalizeId(marketId);

    if (
      !owner || !ready || !online || blocked.current ||
      !SUPPORTED_IDS.has(id) ||
      !TIMEFRAMES.has(interval) ||
      !Number.isInteger(limit) ||
      limit < 10 || limit > 200
    ) {
      return { success: false, reason: "chart-unavailable" };
    }

    const key = `${id}:${interval}:${limit}`;
    const cached = chartCache.current.get(key);

    if (cached && cached.expiresAt > Date.now()) {
      setCharts((previous) => ({
        ...previous,
        [`${id}:${interval}`]: cached.data,
      }));

      return { success: true, cached: true, data: cached.data };
    }

    if (chartRequest.current) {
      return { success: false, reason: "busy" };
    }

    if (
      Date.now() - lastChartAttempt.current <
      CONFIG.minimumRequestGapMs
    ) {
      return { success: false, reason: "cooldown" };
    }

    const controller = new AbortController();

    chartRequest.current = controller;
    lastChartAttempt.current = Date.now();

    setChartLoading(true);
    setChartError(null);

    try {
      const result = await requestMarketApi(
        CONFIG.candlesEndpoint,
        {
          market: id,
          timeframe: interval,
          limit: String(limit),
        },
        controller
      );

      if (
        !mounted.current ||
        controller.signal.aborted ||
        blocked.current
      ) {
        return { success: false, reason: "cancelled" };
      }

      if (
        result.market?.id !== id ||
        result.timeframe !== interval ||
        result.synthetic !== false
      ) {
        throw new Error("Unexpected chart response.");
      }

      const candles = normalizeCandles(result.data);

      if (!candles.length) {
        throw new Error("No valid historical candles available.");
      }

      const data = {
        id,
        pair: CATALOG_MAP.get(id).pair,
        currency: CATALOG_MAP.get(id).quote,
        timeframe: interval,
        candles,
        values: candles.map((item) => item.close),
        source: "twelve_data",
        provider: CONFIG.provider,
        synthetic: false,
        isLive: false,
        fetchedAt: result.fetchedAt || null,
        summary: result.summary || null,
      };

      chartCache.current.set(key, {
        data,
        expiresAt: Date.now() + CONFIG.chartCacheMs,
      });

      while (chartCache.current.size > 50) {
        chartCache.current.delete(
          chartCache.current.keys().next().value
        );
      }

      setCharts((previous) => ({
        ...previous,
        [`${id}:${interval}`]: data,
      }));

      return { success: true, data };
    } catch (failure) {
      if (mounted.current && !blocked.current) {
        handleAccessError(failure);
        setChartError(failure.message || "Chart request failed.");

        if (failure.status === 429) {
          setAutomaticRefresh(false);
        }
      }

      return {
        success: false,
        reason: failure.code || "chart-request-failed",
      };
    } finally {
      if (chartRequest.current === controller) {
        chartRequest.current = null;
        if (mounted.current) setChartLoading(false);
      }
    }
  }, [
    owner, ready, online, selectedMarketId,
    timeframe, handleAccessError,
  ]);

  // CONTROLLED AUTOMATIC QUOTE REFRESH

  useEffect(() => {
    if (!ready || !owner || !online || !automaticRefresh) return;

    function refreshVisibleMarkets() {
      if (document.visibilityState !== "visible") return;

      void refreshMarkets({ playFeedback: false });
    }

    refreshVisibleMarkets();

    const timer = setInterval(
      refreshVisibleMarkets,
      CONFIG.refreshIntervalMs
    );

    return () => clearInterval(timer);
  }, [
    ready, owner, online, automaticRefresh, refreshMarkets,
  ]);

  // DERIVED PROVIDER MARKET DATA

  const markets = useMemo(() => {
    return CATALOG.map((base) => {
      const quote = owner ? quotes[base.id] : null;
      const chart = owner ? charts[`${base.id}:${timeframe}`] : null;

      const timestamp = quote?.timestamp;

      const ageSeconds = timestamp && clock
        ? Math.floor(clock / 1000) - timestamp
        : null;

      const freshness =
        ageSeconds === null || ageSeconds < 0
          ? "unknown"
          : ageSeconds <= 60
            ? "recent"
            : ageSeconds <= 900
              ? "delayed" : "stale";

      return {
        ...base,
        ...quote,
        values: chart?.values || [],
        candles: chart?.candles || [],
        chartTimeframe: chart?.timeframe || null,
        chartSource: chart?.source || "unavailable",
        freshness,
        ageSeconds,
        isLive: false,
        tradable: false,
      };
    });
  }, [owner, quotes, charts, timeframe, clock]);

  const marketMap = useMemo(
    () => new Map(markets.map((market) => [market.id, market])),
    [markets]
  );

  const getMarket = useCallback(
    (id) => marketMap.get(normalizeId(id)) || null,
    [marketMap]
  );

  const getChartData = useCallback((id, interval = timeframe) => {
    const normalized = normalizeId(id);

    return owner
      ? charts[`${normalized}:${interval}`] || null
      : null;
  }, [owner, charts, timeframe]);

  const formatPrice = useCallback(
    (market, value) => formatAssetPrice(market, value), []
  );

  const selectedMarket = getMarket(selectedMarketId);

  const selectedChartData = getChartData(
    selectedMarketId, timeframe
  );

  const cryptoMarkets = useMemo(
    () => markets.filter((m) => m.category === "crypto"), [markets]
  );

  const forexMarkets = useMemo(
    () => markets.filter((m) => m.category === "forex"), [markets]
  );

  const filteredMarkets = useMemo(() => {
    let items = markets.filter(
      (m) => filters.category === "all" || m.category === filters.category
    );

    items = searchMarkets(filters.query, items);

    if (filters.favoritesOnly) {
      items = items.filter((m) => watchlist.includes(m.id));
    }

    if (filters.direction !== "all") {
      items = items.filter((m) => m.direction === filters.direction);
    }

    if (["gainers", "losers"].includes(filters.sortBy)) {
      const available = items.filter(
        (m) => finite(m.changePercent) !== null
      );

      const unavailable = items.filter(
        (m) => finite(m.changePercent) === null
      );

      return [...sortMarkets(available, filters.sortBy), ...unavailable];
    }

    return sortMarkets(items, filters.sortBy);
  }, [markets, filters, watchlist]);

  const watchlistMarkets = useMemo(
    () => watchlist.map((id) => marketMap.get(id)).filter(Boolean),
    [watchlist, marketMap]
  );

  const statistics = useMemo(
    () => buildStatistics(markets, filters.category),
    [markets, filters.category]
  );

  const globalStatistics = useMemo(
    () => buildStatistics(markets), [markets]
  );

  const cryptoStatistics = useMemo(
    () => buildStatistics(markets, "crypto"), [markets]
  );

  const forexStatistics = useMemo(
    () => buildStatistics(markets, "forex"), [markets]
  );

  const topGainers = useMemo(
    () => markets
      .filter((m) =>
        (filters.category === "all" || m.category === filters.category) &&
        m.changePercent > 0
      )
      .sort((a, b) => b.changePercent - a.changePercent)
      .slice(0, 5),
    [markets, filters.category]
  );

  const topLosers = useMemo(
    () => markets
      .filter((m) =>
        (filters.category === "all" || m.category === filters.category) &&
        m.changePercent < 0
      )
      .sort((a, b) => a.changePercent - b.changePercent)
      .slice(0, 5),
    [markets, filters.category]
  );

  const status = useMemo(() => ({
    ...connectionStatus,

    status: !owner
      ? "restricted"
      : !online
        ? "offline"
        : connectionStatus.status,

    providerConnected: Boolean(
      owner && online && connectionStatus.providerConnected
    ),
  }), [owner, online, connectionStatus]);

  const value = {
    ready,
    loading: !ready,
    refreshing,
    error,
    storageAvailable,
    online,

    connectionStatus: status,
    lastRefreshAt,

    isSampleMode: false,
    isLiveConnected: false,
    isProviderConnected: status.providerConnected,
    tradingEnabled: false,
    streamingEnabled: false,

    markets,
    cryptoMarkets,
    forexMarkets,
    filteredMarkets,

    filters,
    updateFilters,
    setCategory,
    setSearch,
    setSortBy,
    setDirection,
    setFavoritesOnly,
    resetFilters,

    selectedMarketId,
    selectedMarket,
    selectedChartData,
    selectMarket,
    selectMarketByPair,

    watchlist,
    watchlistMarkets,
    watchlistCount: watchlist.length,
    isFavorite,
    addToWatchlist,
    removeFromWatchlist,
    toggleFavorite,
    clearWatchlist,
    resetWatchlist,

    statistics,
    globalStatistics,
    cryptoStatistics,
    forexStatistics,
    topGainers,
    topLosers,

    getMarket,
    getChartData,
    formatPrice,

    refreshMarkets,
    refreshChart,
    chartLoading,
    chartError,

    automaticRefresh,
    setAutomaticRefresh,

    provider: CONFIG.provider,
    config: CONFIG,
  };

  return (
    <MarketContext.Provider value={value}>
      {children}
    </MarketContext.Provider>
  );
}

// PRIMARY GLOBAL MARKET HOOK

export function useMarket() {
  const context = useContext(MarketContext);

  if (!context) {
    throw new Error("useMarket must be used inside MarketProvider.");
  }

  return context;
}

// MARKET DATA HOOK

export function useMarketData() {
  const context = useMarket();

  return {
    ready: context.ready,
    loading: context.loading,
    refreshing: context.refreshing,
    error: context.error,
    markets: context.markets,
    cryptoMarkets: context.cryptoMarkets,
    forexMarkets: context.forexMarkets,
    getMarket: context.getMarket,
    formatPrice: context.formatPrice,
    refreshMarkets: context.refreshMarkets,
  };
}

// MARKET FILTER HOOK

export function useMarketFilters() {
  const context = useMarket();

  return {
    filters: context.filters,
    filteredMarkets: context.filteredMarkets,
    updateFilters: context.updateFilters,
    setCategory: context.setCategory,
    setSearch: context.setSearch,
    setSortBy: context.setSortBy,
    setDirection: context.setDirection,
    setFavoritesOnly: context.setFavoritesOnly,
    resetFilters: context.resetFilters,
  };
}

// WATCHLIST HOOK

export function useWatchlist() {
  const context = useMarket();

  return {
    ready: context.ready,
    storageAvailable: context.storageAvailable,
    watchlist: context.watchlist,
    watchlistMarkets: context.watchlistMarkets,
    count: context.watchlistCount,
    isFavorite: context.isFavorite,
    addToWatchlist: context.addToWatchlist,
    removeFromWatchlist: context.removeFromWatchlist,
    toggleFavorite: context.toggleFavorite,
    clearWatchlist: context.clearWatchlist,
    resetWatchlist: context.resetWatchlist,
  };
}

// SELECTED MARKET AND CHART HOOK

export function useSelectedMarket() {
  const context = useMarket();

  return {
    selectedMarketId: context.selectedMarketId,
    selectedMarket: context.selectedMarket,
    selectedChartData: context.selectedChartData,
    selectMarket: context.selectMarket,
    selectMarketByPair: context.selectMarketByPair,
    getChartData: context.getChartData,
    formatPrice: context.formatPrice,
    refreshChart: context.refreshChart,
    chartLoading: context.chartLoading,
    chartError: context.chartError,
  };
}

// MARKET STATISTICS HOOK

export function useMarketStatistics() {
  const context = useMarket();

  return {
    statistics: context.statistics,
    globalStatistics: context.globalStatistics,
    cryptoStatistics: context.cryptoStatistics,
    forexStatistics: context.forexStatistics,
    topGainers: context.topGainers,
    topLosers: context.topLosers,
  };
}

// MARKET CONNECTION HOOK

export function useMarketConnection() {
  const context = useMarket();

  return {
    ready: context.ready,
    loading: context.loading,
    refreshing: context.refreshing,
    error: context.error,
    status: context.connectionStatus,
    lastRefreshAt: context.lastRefreshAt,
    isSampleMode: context.isSampleMode,
    isLiveConnected: context.isLiveConnected,
    isProviderConnected: context.isProviderConnected,
    tradingEnabled: context.tradingEnabled,
    automaticRefresh: context.automaticRefresh,
    setAutomaticRefresh: context.setAutomaticRefresh,
    refreshMarkets: context.refreshMarkets,
  };
}

// END — SPL TRADEX PRO
// ADVANCED GLOBAL LIVE MARKET CONTEXT V2.0
