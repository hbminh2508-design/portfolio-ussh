"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Hồ sơ" },
  { href: "/baituong", label: "Tài liệu" },
  { href: "/tongket", label: "Tổng kết" },
];

export default function Navbar() {
  const pathname = usePathname();
  return (
    <header className="masthead">
      <div className="container masthead-inner">
        <Link href="/" className="brand">
          <Image src="/logo-ussh.png" width={52} height={52} alt="" />
          <span><strong>Portfolio USSH</strong><small>Hồ sơ học tập cá nhân</small></span>
        </Link>
        <nav aria-label="Điều hướng chính">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
