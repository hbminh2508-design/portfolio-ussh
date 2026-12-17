import type { Metadata } from "next";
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
      </body>
    </html>
  );
}
