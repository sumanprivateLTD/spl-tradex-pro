
"use client";

// ==========================================
// SPL TRADEX PRO
// ADVANCED GLOBAL MARKET CONTEXT
// VERSION 1.0
// ==========================================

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
  getMarketChartData,
  getMarketEngineStatus,
  getMarketStatistics,
  getTopGainers,
  getTopLosers,
  filterMarkets,
  formatAssetPrice,
  normalizeWatchlist,
  readWatchlist,
  saveWatchlist,
  toggleWatchlistAsset,
  getWatchlistMarkets,
} from "@/lib/market-engine";

import {
  useAppPreferences,
} from "@/context/AppPreferencesContext";

// ==========================================
// 01. GLOBAL CONTEXT CONFIGURATION
// ==========================================

const MarketContext = createContext(null);

const MARKET_STORAGE = Object.freeze({
  selectedAsset:
    "spl_tradex_pro_selected_market_v1",

  filters:
    "spl_tradex_pro_market_filters_v1",
});

const DEFAULT_FILTERS = Object.freeze({
  category: "all",

  query: "",

  sortBy: "default",

  direction: "all",

  favoritesOnly: false,
});

const VALID_CATEGORIES = [
  "all",
  "crypto",
  "forex",
];

const VALID_SORT_OPTIONS = [
  "default",
  "gainers",
  "losers",
  "name-asc",
  "name-desc",
];

const VALID_DIRECTIONS = [
  "all",
  "positive",
  "negative",
  "neutral",
];

// ==========================================
// 02. FILTER VALIDATION
// ==========================================

function normalizeFilters(filters = {}) {
  const source =
    filters &&
    typeof filters === "object"
      ? filters
      : {};

  return {
    category:
      VALID_CATEGORIES.includes(
        source.category
      )
        ? source.category
        : DEFAULT_FILTERS.category,

    query:
      typeof source.query === "string"
        ? source.query.slice(
            0,
            MARKET_CONFIG.maximumSearchLength
          )
        : "",

    sortBy:
      VALID_SORT_OPTIONS.includes(
        source.sortBy
      )
        ? source.sortBy
        : DEFAULT_FILTERS.sortBy,

    direction:
      VALID_DIRECTIONS.includes(
        source.direction
      )
        ? source.direction
        : DEFAULT_FILTERS.direction,

    favoritesOnly:
      source.favoritesOnly === true,
  };
}

// ==========================================
// 03. SAFE BROWSER STORAGE
// ==========================================

function readStorage(key, fallback) {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const value =
      window.localStorage.getItem(key);

    return value === null
      ? fallback
      : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(
      key,
      JSON.stringify(value)
    );

    return true;
  } catch {
    return false;
  }
}

// ==========================================
// 04. MARKET SELECTION VALIDATION
// ==========================================

function normalizeSelectedAsset(id) {
  if (typeof id !== "string") {
    return "btc-usd";
  }

  const market = getMarketById(id);

  return market
    ? market.id
    : "btc-usd";
}

// ==========================================
// 05. GLOBAL MARKET PROVIDER
// ==========================================

export function MarketProvider({
  children,
}) {
  const {
    feedback,
  } = useAppPreferences();

  // ========================================
  // 06. INITIALIZATION STATE
  // ========================================

  const [ready, setReady] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [
    storageAvailable,
    setStorageAvailable,
  ] = useState(true);

  // ========================================
  // 07. CENTRAL MARKET STATE
  // ========================================

  const [markets, setMarkets] =
    useState(() => getAllMarkets());

  const [
    connectionStatus,
    setConnectionStatus,
  ] = useState(
    () => getMarketEngineStatus()
  );

  const [
    lastRefreshAt,
    setLastRefreshAt,
  ] = useState(null);

  // ========================================
  // 08. GLOBAL MARKET FILTERS
  // ========================================

  const [filters, setFilters] =
    useState({
      ...DEFAULT_FILTERS,
    });

  // ========================================
  // 09. SELECTED MARKET STATE
  // ========================================

  const [
    selectedMarketId,
    setSelectedMarketId,
  ] = useState("btc-usd");

  // ========================================
  // 10. PERSISTENT WATCHLIST STATE
  // ========================================

  const [watchlist, setWatchlist] =
    useState([
      ...DEFAULT_WATCHLIST,
    ]);

  const watchlistRef = useRef([
    ...DEFAULT_WATCHLIST,
  ]);

  const refreshLock = useRef(false);

  // ========================================
  // 11. INITIALIZE MARKET CONTEXT
  // ========================================

  useEffect(() => {
    try {
      const savedWatchlist =
        readWatchlist();

      const savedAsset =
        readStorage(
          MARKET_STORAGE.selectedAsset,
          "btc-usd"
        );

      const savedFilters =
        readStorage(
          MARKET_STORAGE.filters,
          DEFAULT_FILTERS
        );

      watchlistRef.current =
        savedWatchlist;

      setWatchlist(savedWatchlist);

      setSelectedMarketId(
        normalizeSelectedAsset(
          savedAsset
        )
      );

      setFilters(
        normalizeFilters(savedFilters)
      );

      setMarkets(getAllMarkets());

      setConnectionStatus(
        getMarketEngineStatus()
      );

      setError(null);
    } catch {
      setError(
        "Unable to initialize market data."
      );
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  // ========================================
  // 12. CROSS-TAB SYNCHRONIZATION
  // ========================================

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key ===
          MARKET_CONFIG.watchlistStorageKey ||
        event.key === null
      ) {
        const next = readWatchlist();

        watchlistRef.current = next;

        setWatchlist(next);
      }

      if (
        event.key ===
          MARKET_STORAGE.selectedAsset ||
        event.key === null
      ) {
        setSelectedMarketId(
          normalizeSelectedAsset(
            readStorage(
              MARKET_STORAGE.selectedAsset,
              "btc-usd"
            )
          )
        );
      }

      if (
        event.key ===
          MARKET_STORAGE.filters ||
        event.key === null
      ) {
        setFilters(
          normalizeFilters(
            readStorage(
              MARKET_STORAGE.filters,
              DEFAULT_FILTERS
            )
          )
        );
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, []);

  // ========================================
  // 13. SAVE MARKET FILTERS
  // ========================================

  useEffect(() => {
    if (!ready) return;

    const saved = writeStorage(
      MARKET_STORAGE.filters,
      filters
    );

    if (!saved) {
      setStorageAvailable(false);
    }
  }, [filters, ready]);

  // ========================================
  // 14. SAVE SELECTED MARKET
  // ========================================

  useEffect(() => {
    if (!ready) return;

    const saved = writeStorage(
      MARKET_STORAGE.selectedAsset,
      selectedMarketId
    );

    if (!saved) {
      setStorageAvailable(false);
    }
  }, [selectedMarketId, ready]);

  // ========================================
  // 15. MARKET FILTER CONTROLLER
  // ========================================

  const updateFilters = useCallback(
    (patch = {}) => {
      setFilters((previous) =>
        normalizeFilters({
          ...previous,
          ...patch,
        })
      );
    },
    []
  );

  const setCategory = useCallback(
    (category) => {
      updateFilters({ category });
    },
    [updateFilters]
  );

  const setSearch = useCallback(
    (query) => {
      updateFilters({ query });
    },
    [updateFilters]
  );

  const setSortBy = useCallback(
    (sortBy) => {
      updateFilters({ sortBy });
    },
    [updateFilters]
  );

  const setDirection = useCallback(
    (direction) => {
      updateFilters({ direction });
    },
    [updateFilters]
  );

  const setFavoritesOnly = useCallback(
    (favoritesOnly) => {
      updateFilters({
        favoritesOnly:
          favoritesOnly === true,
      });
    },
    [updateFilters]
  );

  const resetFilters = useCallback(
    () => {
      setFilters({
        ...DEFAULT_FILTERS,
      });
    },
    []
  );

  // ========================================
  // 16. MARKET SELECTION CONTROLLER
  // ========================================

  const selectMarket = useCallback(
    (marketId) => {
      const market =
        getMarketById(marketId);

      if (!market) {
        return false;
      }

      setSelectedMarketId(
        market.id
      );

      return true;
    },
    []
  );

  const selectMarketByPair =
    useCallback(
      (pair) => {
        const market =
          getMarketByPair(pair);

        if (!market) {
          return false;
        }

        setSelectedMarketId(
          market.id
        );

        return true;
      },
      []
    );

  // ========================================
  // 17. WATCHLIST SAVE CONTROLLER
  // ========================================

  const updateWatchlist = useCallback(
    (nextWatchlist) => {
      const normalized =
        normalizeWatchlist(
          nextWatchlist
        );

      watchlistRef.current =
        normalized;

      setWatchlist(normalized);

      const result =
        saveWatchlist(normalized);

      if (!result.success) {
        setStorageAvailable(false);
      }

      return result;
    },
    []
  );

  // ========================================
  // 18. ADD WATCHLIST ASSET
  // ========================================

  const addToWatchlist = useCallback(
    (marketId) => {
      if (!ready) return false;

      const market =
        getMarketById(marketId);

      if (!market) return false;

      const current =
        watchlistRef.current;

      if (current.includes(market.id)) {
        return true;
      }

      if (
        current.length >=
        MARKET_CONFIG.maximumWatchlistSize
      ) {
        return false;
      }

      updateWatchlist([
        ...current,
        market.id,
      ]);

      return true;
    },
    [ready, updateWatchlist]
  );

  // ========================================
  // 19. REMOVE WATCHLIST ASSET
  // ========================================

  const removeFromWatchlist =
    useCallback(
      (marketId) => {
        if (!ready) return false;

        updateWatchlist(
          watchlistRef.current.filter(
            (id) => id !== marketId
          )
        );

        return true;
      },
      [ready, updateWatchlist]
    );

  // ========================================
  // 20. TOGGLE WATCHLIST ASSET
  // ========================================

  const toggleFavorite = useCallback(
    (marketId) => {
      if (!ready) return false;

      const market =
        getMarketById(marketId);

      if (!market) return false;

      const current =
        watchlistRef.current;

      const next =
        toggleWatchlistAsset(
          current,
          market.id
        );

      updateWatchlist(next);

      return next.includes(
        market.id
      );
    },
    [ready, updateWatchlist]
  );

  // ========================================
  // 21. WATCHLIST MANAGEMENT
  // ========================================

  const isFavorite = useCallback(
    (marketId) =>
      watchlist.includes(marketId),
    [watchlist]
  );

  const clearWatchlist = useCallback(
    () => {
      if (!ready) return;

      updateWatchlist([]);
    },
    [ready, updateWatchlist]
  );

  const resetWatchlist = useCallback(
    () => {
      if (!ready) return;

      updateWatchlist([
        ...DEFAULT_WATCHLIST,
      ]);
    },
    [ready, updateWatchlist]
  );

  // ========================================
  // 22. SAMPLE DATA REFRESH CONTROLLER
  // ========================================

  const refreshMarkets = useCallback(
    ({ playFeedback = true } = {}) => {
      if (
        !ready ||
        refreshLock.current
      ) {
        return {
          success: false,
          reason: "not-ready-or-busy",
        };
      }

      refreshLock.current = true;

      setRefreshing(true);

      setError(null);

      try {
        const nextMarkets =
          getAllMarkets();

        const status =
          getMarketEngineStatus();

        setMarkets(nextMarkets);

        setConnectionStatus(status);

        // Local sample reload timestamp.
        // Not a live quote timestamp.

        setLastRefreshAt(
          new Date().toISOString()
        );

        if (playFeedback) {
          void feedback("click");
        }

        return {
          success: true,

          mode: "sample",

          count: nextMarkets.length,
        };
      } catch {
        setError(
          "Unable to refresh market data."
        );

        if (playFeedback) {
          void feedback("error");
        }

        return {
          success: false,

          reason: "refresh-failed",
        };
      } finally {
        refreshLock.current = false;

        setRefreshing(false);
      }
    },
    [ready, feedback]
  );

  // ========================================
  // 23. DERIVED MARKET STATE
  // ========================================

  const selectedMarket = useMemo(
    () =>
      markets.find(
        (market) =>
          market.id === selectedMarketId
      ) || null,
    [markets, selectedMarketId]
  );

  const cryptoMarkets = useMemo(
    () =>
      markets.filter(
        (market) =>
          market.category === "crypto"
      ),
    [markets]
  );

  const forexMarkets = useMemo(
    () =>
      markets.filter(
        (market) =>
          market.category === "forex"
      ),
    [markets]
  );

  // ========================================
  // 24. ADVANCED FILTERED MARKETS
  // ========================================

  const filteredMarkets = useMemo(
    () =>
      filterMarkets({
        ...filters,
        favorites: watchlist,
      }),
    [filters, watchlist, markets]
  );

  // ========================================
  // 25. WATCHLIST MARKET DATA
  // ========================================

  const watchlistMarkets = useMemo(
    () =>
      getWatchlistMarkets(
        watchlist
      ),
    [watchlist, markets]
  );

  // ========================================
  // 26. MARKET STATISTICS
  // ========================================

  const statistics = useMemo(
    () =>
      getMarketStatistics(
        filters.category
      ),
    [filters.category, markets]
  );

  const globalStatistics = useMemo(
    () =>
      getMarketStatistics("all"),
    [markets]
  );

  const cryptoStatistics = useMemo(
    () =>
      getMarketStatistics("crypto"),
    [markets]
  );

  const forexStatistics = useMemo(
    () =>
      getMarketStatistics("forex"),
    [markets]
  );

  // ========================================
  // 27. MARKET MOVERS
  // ========================================

  const topGainers = useMemo(
    () =>
      getTopGainers(
        filters.category,
        5
      ),
    [filters.category, markets]
  );

  const topLosers = useMemo(
    () =>
      getTopLosers(
        filters.category,
        5
      ),
    [filters.category, markets]
  );

  // ========================================
  // 28. SELECTED MARKET CHART DATA
  // ========================================

  const selectedChartData = useMemo(
    () =>
      getMarketChartData(
        selectedMarketId
      ),
    [selectedMarketId, markets]
  );

  // ========================================
  // 29. MARKET LOOKUP UTILITIES
  // ========================================

  const getMarket = useCallback(
    (marketId) =>
      getMarketById(marketId),
    []
  );

  const getChartData = useCallback(
    (marketId) =>
      getMarketChartData(marketId),
    []
  );

  const formatPrice = useCallback(
    (market, value) =>
      formatAssetPrice(
        market,
        value
      ),
    []
  );

  // ========================================
  // 30. GLOBAL CONTEXT VALUE
  // ========================================

  const contextValue = useMemo(
    () => ({
      // Application state

      ready,

      loading,

      refreshing,

      error,

      storageAvailable,

      // Connection state

      connectionStatus,

      lastRefreshAt,

      isSampleMode:
        connectionStatus.mode ===
        "sample",

      isLiveConnected:
        connectionStatus.liveConnected
          === true,

      tradingEnabled:
        connectionStatus.tradingEnabled
          === true,

      // Market collections

      markets,

      cryptoMarkets,

      forexMarkets,

      filteredMarkets,

      // Market filters

      filters,

      updateFilters,

      setCategory,

      setSearch,

      setSortBy,

      setDirection,

      setFavoritesOnly,

      resetFilters,

      // Selected market

      selectedMarketId,

      selectedMarket,

      selectedChartData,

      selectMarket,

      selectMarketByPair,

      // Watchlist

      watchlist,

      watchlistMarkets,

      watchlistCount:
        watchlist.length,

      isFavorite,

      addToWatchlist,

      removeFromWatchlist,

      toggleFavorite,

      clearWatchlist,

      resetWatchlist,

      // Market statistics

      statistics,

      globalStatistics,

      cryptoStatistics,

      forexStatistics,

      topGainers,

      topLosers,

      // Market utilities

      getMarket,

      getChartData,

      formatPrice,

      refreshMarkets,
    }),
    [
      ready,
      loading,
      refreshing,
      error,
      storageAvailable,
      connectionStatus,
      lastRefreshAt,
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
    ]
  );

  return (
    <MarketContext.Provider
      value={contextValue}
    >
      {children}
    </MarketContext.Provider>
  );
}

// ==========================================
// 31. PRIMARY GLOBAL MARKET HOOK
// ==========================================

export function useMarket() {
  const context =
    useContext(MarketContext);

  if (!context) {
    throw new Error(
      "useMarket must be used inside MarketProvider."
    );
  }

  return context;
}

// ==========================================
// 32. MARKET DATA HOOK
// ==========================================

export function useMarketData() {
  const context = useMarket();

  return {
    ready: context.ready,

    loading: context.loading,

    refreshing: context.refreshing,

    error: context.error,

    markets: context.markets,

    cryptoMarkets:
      context.cryptoMarkets,

    forexMarkets:
      context.forexMarkets,

    getMarket:
      context.getMarket,

    formatPrice:
      context.formatPrice,

    refreshMarkets:
      context.refreshMarkets,
  };
}

// ==========================================
// 33. MARKET FILTER HOOK
// ==========================================

export function useMarketFilters() {
  const context = useMarket();

  return {
    filters:
      context.filters,

    filteredMarkets:
      context.filteredMarkets,

    updateFilters:
      context.updateFilters,

    setCategory:
      context.setCategory,

    setSearch:
      context.setSearch,

    setSortBy:
      context.setSortBy,

    setDirection:
      context.setDirection,

    setFavoritesOnly:
      context.setFavoritesOnly,

    resetFilters:
      context.resetFilters,
  };
}

// ==========================================
// 34. WATCHLIST HOOK
// ==========================================

export function useWatchlist() {
  const context = useMarket();

  return {
    ready: context.ready,

    storageAvailable:
      context.storageAvailable,

    watchlist:
      context.watchlist,

    watchlistMarkets:
      context.watchlistMarkets,

    count:
      context.watchlistCount,

    isFavorite:
      context.isFavorite,

    addToWatchlist:
      context.addToWatchlist,

    removeFromWatchlist:
      context.removeFromWatchlist,

    toggleFavorite:
      context.toggleFavorite,

    clearWatchlist:
      context.clearWatchlist,

    resetWatchlist:
      context.resetWatchlist,
  };
}

// ==========================================
// 35. SELECTED MARKET HOOK
// ==========================================

export function useSelectedMarket() {
  const context = useMarket();

  return {
    selectedMarketId:
      context.selectedMarketId,

    selectedMarket:
      context.selectedMarket,

    selectedChartData:
      context.selectedChartData,

    selectMarket:
      context.selectMarket,

    selectMarketByPair:
      context.selectMarketByPair,

    getChartData:
      context.getChartData,

    formatPrice:
      context.formatPrice,
  };
}

// ==========================================
// 36. MARKET STATISTICS HOOK
// ==========================================

export function useMarketStatistics() {
  const context = useMarket();

  return {
    statistics:
      context.statistics,

    globalStatistics:
      context.globalStatistics,

    cryptoStatistics:
      context.cryptoStatistics,

    forexStatistics:
      context.forexStatistics,

    topGainers:
      context.topGainers,

    topLosers:
      context.topLosers,
  };
}

// ==========================================
// 37. MARKET CONNECTION HOOK
// ==========================================

export function useMarketConnection() {
  const context = useMarket();

  return {
    ready:
      context.ready,

    loading:
      context.loading,

    refreshing:
      context.refreshing,

    error:
      context.error,

    status:
      context.connectionStatus,

    lastRefreshAt:
      context.lastRefreshAt,

    isSampleMode:
      context.isSampleMode,

    isLiveConnected:
      context.isLiveConnected,

    tradingEnabled:
      context.tradingEnabled,

    refreshMarkets:
      context.refreshMarkets,
  };
}

// ==========================================
// END — SPL TRADEX PRO
// ADVANCED GLOBAL MARKET CONTEXT V1
// ==========================================
