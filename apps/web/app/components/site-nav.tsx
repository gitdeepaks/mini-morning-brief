"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/", label: "Brief" },
  { href: "/watchlist", label: "Watchlist" },
];

export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Pages">
      {pages.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
