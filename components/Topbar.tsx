"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Topbar() {
  const path = usePathname() || "/";
  const isAdmin = path.startsWith("/admin");
  return (
    <header className="topbar">
      <div className="brand">
        TrueStock <span className="mark">{isAdmin ? "Admin" : "Verify"}</span>
      </div>
      <nav className="nav">
        <Link href="/" className={!isAdmin ? "active" : ""}>
          Verify
        </Link>
        <Link href="/admin" className={isAdmin ? "active" : ""}>
          Admin
        </Link>
      </nav>
    </header>
  );
}
