"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Topbar() {
  const path = usePathname() || "/";
  const isAdmin = path.startsWith("/admin");
  const isDevices = path.startsWith("/devices");
  const mark = isAdmin ? "Admin" : isDevices ? "My devices" : "Verify";
  return (
    <header className="topbar">
      <div className="brand">
        TrueStock <span className="mark">{mark}</span>
      </div>
      <nav className="nav">
        <Link href="/" className={!isAdmin && !isDevices ? "active" : ""}>
          Verify
        </Link>
        <Link href="/devices" className={isDevices ? "active" : ""}>
          My devices
        </Link>
        <Link href="/admin" className={isAdmin ? "active" : ""}>
          Admin
        </Link>
      </nav>
    </header>
  );
}
