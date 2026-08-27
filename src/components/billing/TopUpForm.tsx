"use client";

import { useState } from "react";

const PACKAGES = [5000, 10000, 25000];

function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function TopUpForm() {
  const [customAmount, setCustomAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(amountUsdCents: number) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountUsdCents }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't start checkout.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Couldn't start checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-medium text-black/60 uppercase dark:text-white/60">Add funds</p>
      <div className="flex gap-3">
        {PACKAGES.map((amount) => (
          <button
            key={amount}
            type="button"
            disabled={loading}
            onClick={() => startCheckout(amount)}
            className="flex-1 rounded-md border border-black/15 px-4 py-3 text-center text-sm font-medium hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/10"
          >
            {formatUsd(amount)}
          </button>
        ))}
      </div>

      <div className="flex items-end gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-black/60 dark:text-white/60">Custom amount (USD)</label>
          <input
            type="number"
            min={5}
            max={5000}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            className="rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 focus:outline-none dark:border-white/15 dark:bg-white/5"
          />
        </div>
        <button
          type="button"
          disabled={loading || !customAmount}
          onClick={() => startCheckout(Math.round(Number(customAmount) * 100))}
          className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add funds
        </button>
      </div>

      {error && <p className="text-sm text-danger-600 dark:text-danger-500">{error}</p>}
    </div>
  );
}
