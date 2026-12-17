"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, LogOut, Upload } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { defaultProfile, type Assignment, type PortfolioDocument, webUrl, weekLabel, weeks } from "@/lib/portfolio";
import { documentBucket, supabase } from "@/lib/supabase";

const imageTypes: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
};

const initialAssignments: Assignment[] = weeks.map((week) => ({
  week_number: week,
  title: week === 7 ? "Báo cáo thu hoạch" : `Bài tập tuần ${week}`,
  description: "",
  pdf_url: null,
}));

const profileFields = [
  ["full_name", "Họ và tên"],
  ["student_id", "Mã sinh viên"],
  ["class_name", "Lớp"],
  ["course_name", "Học phần"],
] as const;

function errorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error
    ? String(error.message)
    : "Vui lòng thử lại.";
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>();
  const [authorized, setAuthorized] = useState(false);
  const [authStatus, setAuthStatus] = useState("");
  const [createAccount, setCreateAccount] = useState(false);
  const [profile, setProfile] = useState(defaultProfile);
  const [savedProfile, setSavedProfile] = useState(defaultProfile);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [documents, setDocuments] = useState<PortfolioDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [profileStatus, setProfileStatus] = useState("");
  const [assignmentStatus, setAssignmentStatus] = useState("");
  const [documentStatus, setDocumentStatus] = useState({ message: "", id: "" });

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, current) => {
      if (event === "TOKEN_REFRESHED") return;
      setSession((previous) => previous?.user.id === current?.user.id && previous !== undefined ? previous : current);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client || !session) return;
    let alive = true;

    async function loadAdmin() {
      if (!client) return;
      const permission = await client.rpc("can_manage_portfolio");
      if (!alive) return;
      if (!permission.data || permission.error) {
        setAuthorized(false);
        setAuthStatus(permission.error ? "Không kiểm tra được quyền chỉnh sửa." : "Tài khoản này chưa có quyền chỉnh sửa.");
        return;
      }
      setAuthorized(true);
      const [profileResult, assignmentResult, documentResult] = await Promise.all([
        client.from("profiles").select("*").eq("id", "main").maybeSingle(),
        client.from("assignments").select("week_number,title,description,pdf_url").order("week_number"),
        client.from("portfolio_documents").select("id,title,description,week_number,storage_path,published").order("created_at", { ascending: false }),
      ]);
      if (!alive) return;
      if (profileResult.error || assignmentResult.error || documentResult.error) {
        setLoadFailed(true);
      } else {
        const currentProfile = profileResult.data ?? defaultProfile;
        setProfile(currentProfile);
        setSavedProfile(currentProfile);
        setAssignments(initialAssignments.map((item) =>
          assignmentResult.data.find((saved) => saved.week_number === item.week_number) ?? item));
        setDocuments(documentResult.data);
      }
      setLoading(false);
    }

    void loadAdmin();
    return () => { alive = false; };
  }, [session]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const form = new FormData(event.currentTarget);
    setBusy("login");
    setAuthStatus("");
    const credentials = {
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    };
    if (createAccount) {
      const { error } = await supabase.auth.signUp({
        ...credentials,
        options: { emailRedirectTo: new URL("/admin", window.location.origin).href },
      });
      setAuthStatus(error
        ? `Không gửi được email xác minh. ${error.message}`
        : "Hãy xác minh email rồi quay lại trang này để đăng nhập. Quyền chỉnh sửa chỉ áp dụng cho email đã được cấp quyền.");
    } else {
      const { error } = await supabase.auth.signInWithPassword(credentials);
      if (error) setAuthStatus("Không đăng nhập được. Kiểm tra email, mật khẩu và bước xác minh email.");
    }
    setBusy("");
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      setAuthStatus("Không đăng xuất được. Vui lòng thử lại.");
      return;
    }
    setAuthorized(false);
    setAuthStatus("");
    setLoading(true);
    setLoadFailed(false);
    setSession(null);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase;
    if (!client) return;
    const element = event.currentTarget;
    const fields = new FormData(element);
    const next = { ...profile };
    const assets = client.storage.from("portfolio-assets");
    const staged: string[] = [];
    setBusy("profile");
    setProfileStatus("Đang lưu hồ sơ…");

    try {
      for (const [field, folder] of [["avatar_url", "profile"], ["background_url", "backgrounds"]] as const) {
        const file = fields.get(field);
        if (!(file instanceof File) || !file.size) continue;
        const extension = imageTypes[file.type];
        if (!extension || file.size > 8 * 1024 * 1024) throw new Error("Chọn ảnh JPG, PNG, WebP hoặc AVIF tối đa 8 MB.");
        const path = `${folder}/${crypto.randomUUID()}.${extension}`;
        const { error } = await assets.upload(path, file, { contentType: file.type });
        if (error) throw error;
        staged.push(path);
        next[field] = assets.getPublicUrl(path).data.publicUrl;
      }
      const payload = {
        full_name: next.full_name,
        student_id: next.student_id,
        class_name: next.class_name,
        course_name: next.course_name,
        intro_text: next.intro_text,
        avatar_url: next.avatar_url,
        background_url: next.background_url,
      };
      const { data, error } = await client.from("profiles").update(payload).eq("id", "main")
        .eq("updated_at", savedProfile.updated_at ?? "").select().maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Hồ sơ đã thay đổi. Hãy tải lại trang trước khi lưu.");
      setProfile(data);
      setSavedProfile(data);
      element.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((input) => { input.value = ""; });
      setProfileStatus("Đã lưu hồ sơ.");
    } catch (error) {
      if (staged.length) {
        const { data: current } = await client.from("profiles").select("avatar_url,background_url").eq("id", "main").maybeSingle();
        if (current) {
          const unused = staged.filter((path) => ![current.avatar_url, current.background_url].includes(assets.getPublicUrl(path).data.publicUrl));
          if (unused.length) await assets.remove(unused);
        }
      }
      setProfileStatus(`Không lưu được hồ sơ. ${errorMessage(error)}`);
    } finally {
      setBusy("");
    }
  }

  async function saveAssignments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy("assignments");
    setAssignmentStatus("Đang lưu danh mục…");
    const { error } = await supabase.from("assignments").upsert(assignments.map(({ week_number, title, description }) => ({
      week_number, title, description,
    })), { onConflict: "week_number" });
    setAssignmentStatus(error ? `Không lưu được danh mục. ${error.message}` : "Đã lưu danh mục bài tập.");
    setBusy("");
  }

  async function uploadDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client = supabase;
    if (!client) return;
    const element = event.currentTarget;
    const fields = new FormData(element);
    const file = fields.get("pdf");
    const title = String(fields.get("title")).trim();
    if (!(file instanceof File) || file.type !== "application/pdf" || !file.size || file.size > 20 * 1024 * 1024 || !title) {
      setDocumentStatus({ id: "", message: "Nhập tên tài liệu và chọn tệp PDF tối đa 20 MB." });
      return;
    }

    setBusy("document");
    setDocumentStatus({ id: "", message: "Đang tải tài liệu lên…" });
    const path = `${crypto.randomUUID()}.pdf`;
    const bucket = client.storage.from(documentBucket);

    try {
      if (await file.slice(0, 5).text() !== "%PDF-") throw new Error("Tệp đã chọn không phải PDF hợp lệ.");
      const { error: uploadError } = await bucket.upload(path, file, { contentType: "application/pdf" });
      if (uploadError) throw uploadError;
      const week = String(fields.get("week"));
      const { data, error } = await client.from("portfolio_documents").insert({
        title,
        description: String(fields.get("description")).trim(),
        storage_path: path,
        week_number: week ? Number(week) : null,
        published: fields.has("published"),
      }).select().single();
      if (error) {
        await bucket.remove([path]);
        throw error;
      }
      setDocuments((current) => [data, ...current]);
      element.reset();
      setDocumentStatus({ id: "", message: data.published ? "Đã tải và công bố PDF." : "Đã lưu PDF ở chế độ riêng tư." });
    } catch (error) {
      setDocumentStatus({ id: "", message: `Không tải được tài liệu. ${errorMessage(error)}` });
    } finally {
      setBusy("");
    }
  }

  async function changeVisibility(item: PortfolioDocument) {
    if (!supabase) return;
    setBusy(item.id);
    setDocumentStatus({ id: item.id, message: "Đang cập nhật…" });
    const { data, error } = await supabase.from("portfolio_documents").update({ published: !item.published })
      .eq("id", item.id).select().single();
    if (data) setDocuments((current) => current.map((row) => row.id === item.id ? data : row));
    setDocumentStatus({
      id: item.id,
      message: error ? "Không cập nhật được quyền xem." : data.published ? "Đã công bố PDF." : "Đã chuyển PDF về chế độ riêng tư.",
    });
    setBusy("");
  }

  async function previewDocument(item: PortfolioDocument) {
    if (!supabase) return;
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    const { data, error } = await supabase.storage.from(documentBucket).createSignedUrl(item.storage_path, 300);
    if (tab && data) tab.location.replace(data.signedUrl);
    else {
      tab?.close();
      setDocumentStatus({ id: item.id, message: error ? "Không mở được PDF." : "Hãy cho phép mở tab mới để xem PDF." });
    }
  }

  return (
    <main id="noi-dung" className="container page-content">
      <div className="page-heading">
        <p className="eyebrow">Portfolio USSH</p>
        <h1>Chỉnh sửa hồ sơ</h1>
        <p>Cập nhật hồ sơ, bài tập và quyền xem tài liệu.</p>
      </div>
      {!supabase ? <p className="notice">Kho lưu trữ hiện chưa được kết nối.</p> : session === undefined
        ? <p className="notice" role="status">Đang kiểm tra phiên đăng nhập…</p> : !session ? (
        <form className="paper-card admin-card login-card" onSubmit={signIn}>
          <h2>{createAccount ? "Thiết lập tài khoản" : "Đăng nhập để chỉnh sửa"}</h2>
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Mật khẩu<input name="password" type="password" autoComplete={createAccount ? "new-password" : "current-password"} minLength={createAccount ? 8 : undefined} required /></label>
          <div className="admin-actions">
            <button type="submit" className="button button-primary" disabled={Boolean(busy)}>{createAccount ? "Gửi email xác minh" : "Đăng nhập"}</button>
            <button type="button" className="button button-outline" disabled={Boolean(busy)} onClick={() => {
              setAuthStatus("");
              setCreateAccount(!createAccount);
            }}>{createAccount ? "Quay lại đăng nhập" : "Thiết lập lần đầu"}</button>
          </div>
          {authStatus && <p className="notice" role="status">{authStatus}</p>}
        </form>
      ) : (
        <>
          <div className="admin-toolbar">
            <span>{session.user.email}</span>
            <button className="button button-outline" onClick={signOut} disabled={Boolean(busy)}>Đăng xuất <LogOut size={16} /></button>
          </div>
          {authStatus && <p className="notice" role="status">{authStatus}</p>}
          {authorized && (loading || loadFailed) && (
            <p className="notice" role="status">{loadFailed ? "Không tải được dữ liệu hồ sơ. Vui lòng tải lại trang." : "Đang tải dữ liệu hồ sơ…"}</p>
          )}
          {authorized && !loading && !loadFailed && (
            <div className="admin-grid">
              <form className="paper-card admin-card" onSubmit={uploadDocument}>
                <h2>Tải tài liệu PDF</h2>
                <label>Tên tài liệu<input name="title" maxLength={160} required /></label>
                <label>Mục lưu<select name="week" defaultValue="">
                  <option value="">Tài liệu bổ sung</option>
                  {weeks.map((week) => <option key={week} value={week}>{weekLabel(week)}</option>)}
                </select></label>
                <label>Mô tả<textarea name="description" rows={3} maxLength={2000} /></label>
                <label>Tệp PDF (tối đa 20 MB)<input name="pdf" type="file" accept="application/pdf,.pdf" required /></label>
                <label className="checkbox"><input type="checkbox" name="published" /> Công bố cho mọi người có đường dẫn portfolio</label>
                <button type="submit" className="button button-primary" disabled={Boolean(busy)}>Tải lên <Upload size={16} /></button>
                {!documentStatus.id && documentStatus.message && <p className="notice" role="status">{documentStatus.message}</p>}
              </form>
              <section className="paper-card admin-card">
                <h2>PDF đã tải</h2>
                {documents.length === 0 && <p className="empty-state">Chưa có tài liệu tải lên từ mục này.</p>}
                {documents.map((item) => (
                  <div className="admin-document" key={item.id}>
                    <p><strong>{item.title}</strong></p>
                    <p className="description">{item.week_number ? weekLabel(item.week_number) : "Bổ sung"} · {item.published ? "Đã công bố" : "Riêng tư"}</p>
                    <div className="admin-actions">
                      <button type="button" className="button button-outline" onClick={() => previewDocument(item)}>Xem PDF <ArrowUpRight size={15} /></button>
                      <button type="button" className="button button-outline" onClick={() => changeVisibility(item)} disabled={Boolean(busy)}>
                        {item.published ? "Chuyển về riêng tư" : "Công bố"}
                      </button>
                    </div>
                    {documentStatus.id === item.id && <p className="notice" role="status">{documentStatus.message}</p>}
                  </div>
                ))}
              </section>
              <form className="paper-card admin-card" onSubmit={saveProfile}>
                <h2>Hồ sơ sinh viên</h2>
                {profileFields.map(([key, label]) => (
                  <label key={key}>{label}<input value={profile[key]} onChange={(event) => setProfile({ ...profile, [key]: event.target.value })} /></label>
                ))}
                <label>Giới thiệu<textarea value={profile.intro_text} rows={4} onChange={(event) => setProfile({ ...profile, intro_text: event.target.value })} /></label>
                <label>Ảnh chân dung<input name="avatar_url" type="file" accept="image/png,image/jpeg,image/webp,image/avif" /></label>
                <label>Ảnh nền<input name="background_url" type="file" accept="image/png,image/jpeg,image/webp,image/avif" /></label>
                <button className="button button-primary" disabled={Boolean(busy)}>Lưu hồ sơ</button>
                {profileStatus && <p className="notice" role="status">{profileStatus}</p>}
              </form>
              <form className="paper-card admin-card" onSubmit={saveAssignments}>
                <h2>Danh mục bài tập</h2>
                {assignments.map((item, index) => (
                  <details key={item.week_number}>
                    <summary>{weekLabel(item.week_number)}</summary>
                    <label>Tiêu đề<input value={item.title} onChange={(event) => setAssignments((current) => current.map((row, i) => i === index ? { ...row, title: event.target.value } : row))} /></label>
                    <label>Mô tả<textarea value={item.description} rows={2} onChange={(event) => setAssignments((current) => current.map((row, i) => i === index ? { ...row, description: event.target.value } : row))} /></label>
                    {webUrl(item.pdf_url) && <a href={webUrl(item.pdf_url)!} target="_blank" rel="noreferrer">Xem PDF hiện có</a>}
                  </details>
                ))}
                <button className="button button-primary" disabled={Boolean(busy)}>Lưu danh mục</button>
                {assignmentStatus && <p className="notice" role="status">{assignmentStatus}</p>}
              </form>
            </div>
          )}
        </>
      )}
    </main>
  );
}
