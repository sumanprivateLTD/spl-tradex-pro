"""SPL Tradex Pro — Python API foundation."""

from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI(
    title="SPL Tradex Pro API",
    version="0.1.0",
    description="Crypto and forex paper-trading API foundation.",
    docs_url="/docs",
    redoc_url=None,
)


@app.get("/", tags=["System"])
def root():
    return {
        "application": "SPL Tradex Pro",
        "version": app.version,
        "markets": ["crypto", "forex"],
        "trading_mode": "paper",
        "market_data_mode": "sample",
        "real_trading_enabled": False,
        "real_deposits_enabled": False,
        "real_withdrawals_enabled": False,
    }


@app.get("/health", tags=["System"])
def health():
    return JSONResponse(
        content={"status": "ok", "service": "spl-tradex-pro-api"},
        headers={"Cache-Control": "no-store"},
    )
