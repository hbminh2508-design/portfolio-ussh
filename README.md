# Portfolio USSH

Portfolio học tập cá nhân xây dựng bằng Next.js và Supabase. Giảng viên xem bài tập theo tuần, báo cáo tổng kết và tài liệu bổ sung tại `/baituong`.

## Chạy cục bộ

Đặt `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong `.env.local`. Website cũng nhận khóa cũ qua `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Sau đó chạy `npm ci` và `npm run dev`. Dùng các biến tương ứng trên Vercel.

## Lưu tài liệu và quản trị

1. Áp dụng `supabase-schema.sql` bằng SQL Editor của dự án Supabase. Script giữ lại hồ sơ, bài tập và đường dẫn PDF cũ.
2. Cấp quyền cho đúng email quản trị bằng SQL Editor:

   ```sql
   insert into portfolio_private.admins (email)
   values (lower('your-verified-email@example.com'))
   on conflict (email) do nothing;
   ```

3. Thêm URL `/admin` của website vào Authentication → URL Configuration trong Supabase. Người quản trị chọn **Thiết lập lần đầu** tại `/admin` và xác minh email. Nếu dự án giới hạn gửi email, có thể tạo tài khoản trong Authentication → Users.
4. Đăng nhập tại `/admin`. Mục **Tải tài liệu PDF** nhận PDF tối đa 20 MB, xếp theo tuần, tổng kết hoặc tài liệu bổ sung. PDF mới mặc định riêng tư. Chọn **Công bố** để người có đường dẫn portfolio xem mà không cần đăng nhập. Khi chuyển PDF về riêng tư, các liên kết tạm đã cấp còn hiệu lực tối đa 5 phút. Các PDF cũ giữ nguyên quyền xem đã có.
