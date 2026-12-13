"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Deactivate / reactivate one resident.
// Sends POST /api/admin/residents/:id/status with { isActive }.
export default function ResidentStatusButton({
  residentId,
  isActive,
}: {
  residentId: number;
  isActive: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const question = isActive
      ? "Deactivate this resident? They are logged out and their upcoming reservations are cancelled."
      : "Reactivate this resident?";
    if (!window.confirm(question)) return;

    setLoading(true);
    setError(null);
    const response = await fetch(`/api/admin/residents/${residentId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    setLoading(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Could not change the status.");
      return;
    }
    router.refresh();
  }

  return (
    <span className="flex shrink-0 items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={loading}
        className="rounded-md border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700 disabled:opacity-50"
      >
        {loading ? "Saving…" : isActive ? "Deactivate" : "Reactivate"}
      </button>
    </span>
  );
}
