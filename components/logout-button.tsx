"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Calls POST /api/auth/logout, then goes back to the login page.
export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logOut() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void logOut()}
      disabled={loading}
      className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 disabled:opacity-50"
    >
      {loading ? "Logging out…" : "Log out"}
    </button>
  );
}
