"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Counts = { week: number; saved: number; analyse: number; ignored: number; archive: number };

const LINKS: { href: string; label: string; short: string; key?: keyof Counts }[] = [
  { href: "/", label: "This week", short: "Week", key: "week" },
  { href: "/saved", label: "Saved", short: "Saved", key: "saved" },
  { href: "/analyse", label: "To analyse", short: "Analyse", key: "analyse" },
  { href: "/archive", label: "Archive", short: "Archive", key: "archive" },
  { href: "/ignored", label: "Ignored", short: "Ignored", key: "ignored" },
  { href: "/settings", label: "Settings", short: "Settings" },
];

export default function Sidebar({ counts }: { counts: Counts }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav className="panel sidebar" aria-label="Sections">
      <div className="brand">
        The Swipe File<small>Marketing news, every Wednesday</small>
      </div>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="nav-link" aria-current={active(l.href) ? "page" : undefined}>
          <span>
            <span className="full-label">{l.label}</span>
          </span>
          {l.key && <span className="count">{counts[l.key]}</span>}
        </Link>
      ))}
      <form className="signout" action="/api/logout" method="post" style={{ marginTop: 16 }} onSubmit={async (e) => {
        e.preventDefault();
        await fetch("/api/logout", { method: "POST" });
        router.push("/login");
      }}>
        <button className="btn btn-small" style={{ width: "100%" }}>Sign out</button>
      </form>
    </nav>
  );
}
