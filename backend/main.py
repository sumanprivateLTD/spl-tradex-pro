"""SPL Tradex Pro — configured FastAPI application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

if __package__:
    from .config import get_settings
else:
    from config import get_settings

settings = get_settings()
app = FastAPI(
    title=f"{settings.app_name} API",
    version=settings.app_version,
    description="Crypto and forex paper-trading API foundation.",
    docs_url=None if settings.app_mode == "production" else "/docs",
    openapi_url=None if settings.app_mode == "production" else "/openapi.json",
    redoc_url=None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/", tags=["System"])
def root():
    return {
        "application": settings.app_name,
        "version": settings.app_version,
        "markets": list(settings.markets),
        "default_currency": settings.default_currency,
        "trading_mode": settings.trading_mode,
        "market_data_mode": settings.market_data_mode,
        "wallet_mode": settings.wallet_mode,
        "real_trading_enabled": settings.real_trading_enabled,
        "real_deposits_enabled": settings.real_deposits_enabled,
        "real_withdrawals_enabled": settings.real_withdrawals_enabled,
    }


@app.get("/health", tags=["System"])
def health():
    return JSONResponse(
        content={"status": "ok", "service": "spl-tradex-pro-api"},
        headers={"Cache-Control": "no-store"},
    )
