"use client";

import { useState } from "react";

import {
  Volume2,
  VolumeX,
} from "lucide-react";

// ==========================================
// SPL TRADEX PRO
// PREMIUM MARKET DASHBOARD
// ==========================================

// ==========================================
// MARKET DATA CALCULATIONS
// ==========================================

function market(
  symbol: string,
  name: string,
  values: number[],
  digits = 2
) {
  const low = Math.min(...values);

  const high = Math.max(...values);

  const last = values[values.length - 1];

  const change =
    (last / values[0] - 1) * 100;

  const format = (v: number) =>
    v.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  const points = values
    .map((v, i) => {
      const x =
        (600 * i) / (values.length - 1);

      const y =
        184 -
        ((v - low) / (high - low || 1)) *
          168;

      return `${x},${y.toFixed(2)}`;
    })
    .join(" ");

  return {
    symbol,
    name,
    points,

    price: format(last),

    low: format(low),

    high: format(high),

    move:
      (change >= 0 ? "+" : "") +
      change.toFixed(2) +
      "%",

    tone:
      change >= 0
        ? "text-rise"
        : "text-fall",
  };
}

// ==========================================
// CRYPTO & FOREX SAMPLE MARKET DATA
// ==========================================

const markets = [

  // Bitcoin

  market("BTC/USD", "Bitcoin", [
    94210,
    94460,
    94050,
    94900,
    94650,
    95400,
    95710,
    95300,
    96120,
    95890,
    96820,
    96410,
    97250,
  ]),

  // Ethereum

  market("ETH/USD", "Ethereum", [
    3510,
    3540,
    3490,
    3505,
    3450,
    3472,
    3430,
    3460,
    3405,
    3440,
    3420,
    3480,
    3462.5,
  ]),

  // Euro

  market(
    "EUR/USD",
    "Euro",
    [
      1.081,
      1.082,
      1.0802,
      1.083,
      1.085,
      1.084,
      1.086,
      1.087,
      1.085,
      1.086,
      1.084,
      1.087,
      1.0884,
    ],
    4
  ),

  // British Pound

  market(
    "GBP/USD",
    "British pound",
    [
      1.274,
      1.273,
      1.276,
      1.275,
      1.272,
      1.271,
      1.273,
      1.272,
      1.268,
      1.271,
      1.269,
      1.268,
      1.2705,
    ],
    4
  ),
];

// ==========================================
// PREMIUM SOUND ENGINE
// ==========================================

async function chime() {
  const ctx = new AudioContext();

  try {
    await ctx.resume();

    const note =
      ctx.createOscillator();

    const gain =
      ctx.createGain();

    const t = ctx.currentTime;

    note.frequency.value = 740;

    gain.gain.setValueAtTime(
      0.04,
      t
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      t + 0.2
    );

    note
      .connect(gain)
      .connect(ctx.destination);

    note.onended = () => {
      void ctx.close();
    };

    note.start(t);

    note.stop(t + 0.21);

  } catch {
    await ctx.close();

    throw new Error(
      "Sound unavailable"
    );
  }
}

// ==========================================
// MAIN HOME PAGE
// ==========================================

export default function Home() {

  // Selected Market State

  const [selected, setSelected] =
    useState(0);

  // Sound State

  const [sound, setSound] =
    useState(false);

  // Current Market

  const current = markets[selected];

  // Sound Controller

  const play = () => {
    void chime().catch(() =>
      setSound(false)
    );
  };

  return (
    <main className="shell">

      {/* ==================================
          APPLICATION HEADER
      ================================== */}

      <header className="flex items-center gap-3 border-b border-white/10 pb-5">

        {/* Golden Application Logo */}

        <svg
          className="mark size-10"
          viewBox="0 0 40 40"
          aria-hidden="true"
        >
          <path
            fill="#08090b"
            d="M13 7H35L30 13H15L12 17H31L35 22L27 33H5L10 27H25L28 23H9L5 18Z"
          />
        </svg>

        {/* Application Name */}

        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">

          SPL Tradex{" "}

          <span className="text-gold">
            Pro
          </span>

        </h1>

        {/* Sound ON / OFF Button */}

        <button
          type="button"
          aria-label="Sound effects"
          aria-pressed={sound}
          className="ml-auto rounded-full bg-white/5 p-3 text-gold hover:bg-white/10"

          onClick={() => {
            if (!sound) {
              play();
            }

            setSound(!sound);
          }}
        >

          {sound ? (
            <Volume2 size={20} />
          ) : (
            <VolumeX size={20} />
          )}

        </button>

      </header>

      {/* ==================================
          MARKET HEADING
      ================================== */}

      <div className="my-6 flex items-center justify-between sm:my-10">

        <h2 className="text-2xl font-semibold tracking-tight sm:text-4xl">

          Markets

        </h2>

        <span className="rounded-full border border-gold/25 bg-gold/5 px-3 py-1 text-xs text-gold">

          Sample data

        </span>

      </div>

      {/* ==================================
          MAIN DASHBOARD GRID
      ================================== */}

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">

        {/* ==================================
            PREMIUM PRICE CHART CARD
        ================================== */}

        <section
          className="panel p-5 sm:p-8"
          aria-label="Price chart"
        >

          {/* Selected Market Details */}

          <div
            aria-live="polite"
            aria-atomic="true"
          >

            <h3 className="font-medium text-gold">

              {current.name} · {current.symbol}

            </h3>

            {/* Current Market Price */}

            <p className="mt-2 flex flex-wrap items-baseline gap-3">

              <strong className="text-4xl tracking-tight sm:text-5xl">

                ${current.price}

              </strong>

              {/* 24 Hour Percentage */}

              <span className={current.tone}>

                {current.move} · 24h

              </span>

            </p>

          </div>

          {/* ==================================
              ANIMATED GOLDEN PRICE CHART
          ================================== */}

          <svg
            key={current.symbol}
            className="chart mt-7"
            viewBox="0 0 600 200"
            preserveAspectRatio="none"
            role="img"
            aria-label={
              current.symbol +
              " sample price over 24 hours"
            }
          >

            {/* Golden Gradient */}

            <defs>

              <linearGradient
                id="goldFill"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >

                <stop
                  stopColor="#efc872"
                  stopOpacity=".32"
                />

                <stop
                  offset="100%"
                  stopColor="#efc872"
                  stopOpacity="0"
                />

              </linearGradient>

            </defs>

            {/* Chart Background Fill */}

            <polygon
              points={
                "0,200 " +
                current.points +
                " 600,200"
              }
              fill="url(#goldFill)"
            />

            {/* Animated Chart Line */}

            <polyline
              className="trace"
              points={current.points}
              pathLength={1}
              fill="none"
              stroke="#efc872"
              strokeWidth="2.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />

          </svg>

          {/* ==================================
              CHART TIMELINE
          ================================== */}

          <div className="mt-2 flex justify-between text-xs text-zinc-400">

            <span>24h ago</span>

            <span>12h ago</span>

            <span>Latest</span>

          </div>

          {/* ==================================
              MARKET HIGH AND LOW
          ================================== */}

          <dl className="mt-5 grid grid-cols-2 border-t border-white/10 pt-4">

            {/* 24 Hour Low */}

            <div>

              <dt className="text-sm text-zinc-400">

                24h low

              </dt>

              <dd>

                ${current.low}

              </dd>

            </div>

            {/* 24 Hour High */}

            <div className="text-right">

              <dt className="text-sm text-zinc-400">

                24h high

              </dt>

              <dd>

                ${current.high}

              </dd>

            </div>

          </dl>

        </section>

        {/* ==================================
            MARKETS NAVIGATION SECTION
        ================================== */}

        <section
          id="markets"
          tabIndex={-1}
          className="panel scroll-mt-4 p-4 sm:p-6"
          aria-label="Choose a market"
        >

          {/* Market Category Heading */}

          <h3 className="mb-4 px-2 text-lg font-semibold">

            Crypto &amp; Forex

          </h3>

          {/* ==================================
              INTERACTIVE MARKET LIST
          ================================== */}

          {markets.map((item, i) => (

            <button
              key={item.symbol}
              type="button"
              aria-pressed={selected === i}

              onClick={() => {

                setSelected(i);

                if (sound) {
                  play();
                }

              }}

              className="mb-2 flex w-full items-center justify-between rounded-2xl border border-transparent p-3 text-left hover:bg-white/5 aria-pressed:border-gold/40 aria-pressed:bg-gold/10"
            >

              {/* Market Name */}

              <span>

                <b className="block">

                  {item.symbol}

                </b>

                <span className="text-sm text-zinc-400">

                  {item.name}

                </span>

              </span>

              {/* Price and Percentage */}

              <span className="text-right">

                <span className="block">

                  ${item.price}

                </span>

                <span className={item.tone}>

                  {item.move}

                </span>

              </span>

            </button>

          ))}

        </section>

      </div>

      {/* ==================================
          APPLICATION FOOTER
      ================================== */}

      <footer className="mt-6 text-center text-sm text-zinc-400">

        Demo only. Prices are simulated.
        Trading and transfers are disabled.

      </footer>

    </main>
  );
}
