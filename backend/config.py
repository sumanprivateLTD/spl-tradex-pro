"""Central server-side configuration for SPL Tradex Pro."""

import os
from dataclasses import dataclass, field
from functools import lru_cache


def env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


@dataclass(frozen=True)
class Settings:
    app_name: str = "SPL Tradex Pro"
    app_version: str = "0.1.0"
    app_mode: str = field(default_factory=lambda: env("SPL_APP_MODE", "test"))
    default_currency: str = field(default_factory=lambda: env("NEXT_PUBLIC_DEFAULT_CURRENCY", "USD").upper())
    markets: tuple[str, ...] = ("crypto", "forex")
    market_data_mode: str = field(default_factory=lambda: env("MARKET_DATA_MODE", "sample"))
    trading_mode: str = "paper"
    wallet_mode: str = "test"
    real_trading_enabled: bool = False
    real_deposits_enabled: bool = False
    real_withdrawals_enabled: bool = False
    supabase_url: str = field(default_factory=lambda: env("SUPABASE_URL") or env("NEXT_PUBLIC_SUPABASE_URL"))
    supabase_publishable_key: str = field(default_factory=lambda: env("SUPABASE_PUBLISHABLE_KEY") or env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), repr=False)
    supabase_secret_key: str = field(default_factory=lambda: env("SUPABASE_SECRET_KEY"), repr=False)
    market_api_key: str = field(default_factory=lambda: env("TWELVE_DATA_API_KEY"), repr=False)
    webhook_signing_secret: str = field(default_factory=lambda: env("WEBHOOK_SIGNING_SECRET"), repr=False)
    allowed_origins: tuple[str, ...] = field(default_factory=lambda: tuple(dict.fromkeys(x.strip().rstrip("/") for x in env("CORS_ALLOWED_ORIGINS", "http://localhost:3000").split(",") if x.strip())))

    def __post_init__(self) -> None:
        if self.app_mode not in {"test", "development", "production"}:
            raise ValueError("Invalid SPL_APP_MODE")
        if self.market_data_mode not in {"sample", "live"}:
            raise ValueError("Invalid MARKET_DATA_MODE")
        if self.market_data_mode == "live" and not self.market_api_key:
            raise ValueError("Live market data requires TWELVE_DATA_API_KEY")
        if any(not origin.startswith(("https://", "http://")) or "*" in origin for origin in self.allowed_origins):
            raise ValueError("CORS requires explicit HTTP(S) origins")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Load configuration once per server process. Never serialize secrets."""
    return Settings()
