"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Cancels one reservation, then reloads the page data from the server.
export default function CancelButton({ reservationId }: { reservationId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    if (!window.confirm("Cancel this reservation?")) return;
    setLoading(true);
    setError(null);
    const response = await fetch(`/api/reservations/${reservationId}/cancel`, { method: "POST" });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Could not cancel.");
      setLoading(false);
      return;
    }
    router.refresh();
  }

  return (
    <span className="flex items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button
        type="button"
        onClick={() => void cancel()}
        disabled={loading}
        className="rounded-md border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700 disabled:opacity-50"
      >
        {loading ? "Cancelling…" : "Cancel"}
      </button>
    </span>
  );
}
