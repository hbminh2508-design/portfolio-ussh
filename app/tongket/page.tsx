import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = { title: "Tổng kết học phần" };

export default function SummaryPage() {
  return (
    <main id="noi-dung" className="container page-content">
      <div className="page-heading">
        <p className="eyebrow">Báo cáo thu hoạch</p>
        <h1>Tổng kết học phần</h1>
        <p>Nhìn lại quá trình học và những kỹ năng em đã rèn luyện.</p>
        <Link href="/baituong#bao-cao-tong-ket" className="button button-primary">Xem PDF tổng kết <ArrowUpRight size={16} /></Link>
      </div>
      <div className="summary-grid">
        <article className="paper-card prose-card">
          <h2>Suy ngẫm và cảm nhận</h2>
          <p>Cảm nhận cá nhân: Đây là nơi em nhìn lại và nêu bật những kiến thức, kỹ năng quan trọng nhất đã học được; trong đó điểm em tâm đắc nhất là đã biết cách tự nghiên cứu học thuật và phối hợp với các công cụ AI để tối ưu hóa hiệu suất học tập.</p>
          <p>Tuy nhiên, khi bắt tay vào xây dựng Portfolio này, em đã gặp phải những thách thức và khó khăn rất lớn, điển hình là việc quản lý tệp tin quá lộn xộn khiến dữ liệu bị thất lạc, cũng như việc lạm dụng AI quá đà dẫn đến nội dung bài viết bị rập khuôn, thiếu đi tư duy phản biện cá nhân.</p>
          <p>Từ những va vấp đó, em đã tự đánh giá và rút ra bài học kinh nghiệm đắt giá: phải luôn làm chủ công nghệ bằng cách đặt ra nguyên tắc sử dụng AI có trách nhiệm sáng tạo, dùng AI như bạn đồng hành và đồng thời phải sắp xếp thư mục lưu trữ một cách khoa học ngay từ đầu. Những trải nghiệm thực tế này là minh chứng cho sự trưởng thành sâu sắc của bản thân, giúp em biết cách áp dụng các kỹ năng quản lý thông tin và tư duy công nghệ này vào các môn học tiếp theo, hoặc xa hơn là chuẩn bị hành trang để chinh phục các nhà tuyển dụng trong tương lai.</p>
        </article>
        <article className="paper-card prose-card">
          <h2>Quá trình hoàn thành</h2>
          <p>Quá trình hoàn thành học phần là một hành trình chuyển đổi từ bỡ ngỡ ban đầu sang chủ động làm chủ công nghệ. Dù gặp nhiều khó khăn khi làm quen với các khái niệm trừu tượng và công cụ mới, em đã từng bước vượt qua nhờ các buổi thực hành bài bản và bài tập nhóm thực tế. Việc kiên trì thử nghiệm, tự nghiên cứu và liên tục sửa sai khi tương tác với AI không chỉ giúp em đạt kết quả tốt, mà còn hình thành tư duy số nhạy bén để ứng dụng hiệu quả vào học tập.</p>
        </article>
        <article className="paper-card prose-card">
          <h2>Kỹ năng tâm đắc</h2>
          <ul>
            <li><strong>Làm chủ tư duy công nghệ:</strong> Nhận thức rõ AI là trợ lý đắc lực, hiểu cách đặt câu lệnh (prompt) chính xác để điều khiển máy móc thay vì bị lệ thuộc vào công nghệ.</li>
            <li><strong>Tối ưu hóa hiệu suất:</strong> Biết cách ứng dụng các công cụ số để tự động hóa tác vụ, phân tích dữ liệu lớn và tăng tốc độ xử lý công việc, học tập.</li>
            <li><strong>Nâng cao đạo đức và an toàn số:</strong> Ý thức sâu sắc về bảo mật dữ liệu cá nhân, tính bản quyền và trách nhiệm kiểm duyệt thông tin khi sử dụng AI.</li>
          </ul>
        </article>
        <article className="paper-card prose-card">
          <h2>Thách thức gặp phải</h2>
          <ul>
            <li>Nguy cơ phụ thuộc và lười tư duy</li>
            <li>Tốc độ thay đổi và áp lực đào thải</li>
            <li>Độ chính xác và thông tin sai lệch</li>
          </ul>
        </article>
      </div>
    </main>
  );
}
