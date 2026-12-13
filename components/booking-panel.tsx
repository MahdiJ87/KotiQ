"use client";

import { useEffect, useState } from "react";
import { formatTime } from "@/lib/format";

type BookedSlot = {
  id: number;
  startTime: string;
  endTime: string;
  isMine: boolean;
};

// "2026-12-03" for today in the browser's local time.
function todayString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Asks the API for the booked times of one facility on one day.
async function fetchSlots(facilityId: number, date: string): Promise<BookedSlot[]> {
  const dayStart = new Date(`${date}T00:00`); // midnight, local time
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const params = new URLSearchParams({
    from: dayStart.toISOString(),
    to: dayEnd.toISOString(),
  });
  const response = await fetch(`/api/facilities/${facilityId}/reservations?${params}`);
  const data = await response.json().catch(() => null);
  return response.ok && data ? data.reservations : [];
}

// Shows the booked times for the chosen day and a form to book a new time.
export default function BookingPanel({ facilityId }: { facilityId: number }) {
  const [date, setDate] = useState(todayString);
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("19:00");
  // The loaded slots remember WHICH day they belong to.
  const [loaded, setLoaded] = useState<{ date: string; slots: BookedSlot[] } | null>(null);
  // Increased after a booking, to tell the effect below to load again.
  const [reloadCount, setReloadCount] = useState(0);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  // Load the booked times whenever the day changes (or after a booking).
  // `ignore` protects against a slow old answer: if the user picks Monday,
  // then quickly Tuesday, Monday's late answer is thrown away.
  useEffect(() => {
    let ignore = false;
    fetchSlots(facilityId, date).then((slots) => {
      if (!ignore) setLoaded({ date, slots });
    });
    return () => {
      ignore = true;
    };
  }, [facilityId, date, reloadCount]);

  // "Loading" is not stored separately: it is simply "the slots we have are
  // not for the chosen day yet".
  const loadingSlots = loaded?.date !== date;
  const slots = loaded?.slots ?? [];

  async function book() {
    setMessage(null);
    setSaving(true);
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          facilityId,
          // The browser turns local time into an exact moment (ISO, UTC).
          startTime: new Date(`${date}T${startTime}`).toISOString(),
          endTime: new Date(`${date}T${endTime}`).toISOString(),
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setMessage({ text: data?.error ?? "Booking failed.", ok: false });
        return;
      }

      setMessage({ text: "Booked!", ok: true });
      setReloadCount((count) => count + 1); // load the day's slots again
    } catch {
      setMessage({ text: "Could not reach the server.", ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <h2 className="mb-4 text-lg font-semibold">Book a time</h2>
        <form
          className="flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void book();
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            Date
            <input
              type="date"
              required
              min={todayString()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Start
            <input
              type="time"
              required
              step={900}
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            End
            <input
              type="time"
              required
              step={900}
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
          >
            {saving ? "Booking…" : "Book"}
          </button>
        </form>
        {message && (
          <p className={`mt-3 text-sm ${message.ok ? "text-green-600" : "text-red-600"}`}>
            {message.text}
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Booked times on this day</h2>
        {loadingSlots ? (
          <p className="text-sm text-zinc-500">Loading…</p>
        ) : slots.length === 0 ? (
          <p className="text-sm text-zinc-500">Nothing booked yet. The whole day is free.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {slots.map((slot) => (
              <li
                key={slot.id}
                className="flex justify-between rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
              >
                <span>
                  {formatTime(slot.startTime)}–{formatTime(slot.endTime)}
                </span>
                <span className={slot.isMine ? "font-medium text-green-600" : "text-zinc-500"}>
                  {slot.isMine ? "Your booking" : "Booked"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
