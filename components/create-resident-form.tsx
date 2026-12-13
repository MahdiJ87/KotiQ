"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700";

// Form for the admin to create a resident account.
// Sends POST /api/admin/residents, then refreshes the list on the page.
export default function CreateResidentForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [apartmentNumber, setApartmentNumber] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  async function create() {
    setMessage(null);
    setSaving(true);
    try {
      const response = await fetch("/api/admin/residents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, apartmentNumber, password }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setMessage({ text: data?.error ?? "Could not create the resident.", ok: false });
        return;
      }

      setMessage({ text: `Created ${data.resident.name}.`, ok: true });
      // Empty the form so the password does not stay on screen.
      setName("");
      setEmail("");
      setApartmentNumber("");
      setPassword("");
      router.refresh(); // re-run the server component -> the new resident appears
    } catch {
      setMessage({ text: "Could not reach the server.", ok: false });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h2 className="mb-4 text-lg font-semibold">Add a resident</h2>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          Full name
          <input required maxLength={100} value={name}
            onChange={(e) => setName(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input type="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Apartment
          <input required maxLength={10} placeholder="A 12" value={apartmentNumber}
            onChange={(e) => setApartmentNumber(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          First password (min. 8 characters)
          <input type="password" required minLength={8} autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </label>
        <div className="flex items-center gap-4 sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-50"
          >
            {saving ? "Creating…" : "Create resident"}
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
