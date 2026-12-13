"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";

// Admin form: POST /api/announcements, then refresh the list.
export default function AnnouncementForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  async function publish() {
    setMessage(null);
    setSaving(true);
    try {
      const response = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setMessage({ text: data?.error ?? "Could not publish.", ok: false });
        return;
      }

      setMessage({ text: "Published.", ok: true });
      setTitle("");
      setContent("");
      router.refresh();
    } catch {
      setMessage({ text: "Could not reach the server.", ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="mb-4 text-lg font-semibold">New announcement</h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void publish();
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input required maxLength={120} value={title}
            onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Message
          <textarea required maxLength={5000} rows={5} value={content}
            onChange={(e) => setContent(e.target.value)} className={inputClass} />
        </label>
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
          >
            {saving ? "Publishing…" : "Publish"}
          </button>
          {message && (
            <p className={`text-sm ${message.ok ? "text-green-600" : "text-red-600"}`}>
              {message.text}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
