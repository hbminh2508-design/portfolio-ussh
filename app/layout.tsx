import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Portfolio USSH", template: "%s | Portfolio USSH" },
  description: "Hồ sơ học tập, bài tập theo tuần và tài liệu dành cho giảng viên.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a className="skip-link" href="#noi-dung">Đến nội dung chính</a>
        <Navbar />
        {children}
        <footer className="site-footer">
          <div className="container footer-inner">
            <div><strong>Portfolio USSH</strong><p>Hồ sơ học tập cá nhân</p></div>
            <Link href="/admin">Quản trị</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
