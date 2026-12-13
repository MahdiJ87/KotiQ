import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/components/logout-button";

type NavLink = { href: string; label: string };

// Links every logged-in user sees.
const residentLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/announcements", label: "Announcements" },
];

// Extra links only an admin sees.
const adminLinks: NavLink[] = [
  { href: "/admin/residents", label: "Residents" },
  { href: "/admin/reservations", label: "All reservations" },
];

// The frame of the header: no request data, so it can be sent instantly.
// It is also used as the Suspense fallback while the real header loads.
export function HeaderFrame({ children }: { children?: React.ReactNode }) {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="text-lg font-bold">
          KotiQ
        </Link>
        {children}
      </div>
    </header>
  );
}

// The real header. It reads the session cookie, so in the layout it sits
// inside <Suspense> (rule of cacheComponents). Not logged in (for example on
// the login page) -> only the logo is shown.
export default async function SiteHeader() {
  const user = await getCurrentUser();
  if (!user) return <HeaderFrame />;

  const links = user.role === "ADMIN" ? [...residentLinks, ...adminLinks] : residentLinks;

  return (
    <HeaderFrame>
      <nav className="flex flex-wrap items-center gap-4 text-sm">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="hover:underline">
            {link.label}
          </Link>
        ))}
        <span className="text-zinc-500">{user.name}</span>
        <LogoutButton />
      </nav>
    </HeaderFrame>
  );
}
