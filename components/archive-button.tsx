"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Admin button: POST /api/announcements/:id/archive, then refresh.
export default function ArchiveButton({ announcementId }: { announcementId: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function archive() {
    if (!window.confirm("Archive this announcement? Residents will no longer see it.")) return;
    setLoading(true);
    setError(null);
    const response = await fetch(`/api/announcements/${announcementId}/archive`, {
      method: "POST",
    });
    setLoading(false);
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error ?? "Could not archive.");
      return;
    }
    router.refresh();
  }

  return (
    <span className="flex shrink-0 items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button
        type="button"
        onClick={() => void archive()}
        disabled={loading}
        className="rounded-md border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700 disabled:opacity-50"
      >
        {loading ? "Archiving…" : "Archive"}
      </button>
    </span>
  );
}
