import type { Metadata } from "next";
import AssignmentsViewer from "@/components/AssignmentsViewer";
import { supabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "Kho tài liệu" };
export const dynamic = "force-dynamic";

export default async function AssignmentsPage() {
  const [assignments, documents] = supabase ? await Promise.all([
    supabase.from("assignments").select("week_number,title,description,pdf_url").order("week_number"),
    supabase.from("portfolio_documents").select("id,title,description,week_number,storage_path,published")
      .eq("published", true).order("created_at", { ascending: false }),
  ]) : [null, null];

  return (
    <main id="noi-dung" className="container page-content">
      <div className="page-heading">
        <p className="eyebrow">Hồ sơ học tập</p>
        <h1>Kho tài liệu</h1>
        <p>Giảng viên có thể mở trực tiếp các tài liệu đã công bố.</p>
      </div>
      {(!supabase || assignments?.error || documents?.error) && (
        <p className="notice" role="status">Một phần kho tài liệu hiện chưa tải được. Vui lòng thử lại sau.</p>
      )}
      <AssignmentsViewer assignments={assignments?.data ?? []} documents={documents?.data ?? []} />
    </main>
  );
}
