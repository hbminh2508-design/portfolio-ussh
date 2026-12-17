"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Download, FileText, X } from "lucide-react";
import { type Assignment, type PortfolioDocument, webUrl, weekLabel, weeks } from "@/lib/portfolio";
import { documentBucket, supabase } from "@/lib/supabase";

type FileEntry = { title: string; url?: string; path?: string };
type Preview = { title: string; url: string; download?: string } | { title: string; error: string } | { title: string };

export default function AssignmentsViewer({ assignments, documents }: {
  assignments: Assignment[];
  documents: PortfolioDocument[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const previewRequest = useRef(0);
  const [preview, setPreview] = useState<Preview>();

  async function openFile(file: FileEntry) {
    const request = ++previewRequest.current;
    setPreview({ title: file.title });
    dialog.current?.showModal();
    if (file.url) {
      setPreview({ title: file.title, url: file.url });
      return;
    }
    if (!supabase || !file.path) {
      setPreview({ title: file.title, error: "Tài liệu hiện chưa mở được." });
      return;
    }
    const bucket = supabase.storage.from(documentBucket);
    const [view, download] = await Promise.all([
      bucket.createSignedUrl(file.path, 300),
      bucket.createSignedUrl(file.path, 300, { download: true }),
    ]);
    if (previewRequest.current !== request) return;
    setPreview(view.data
      ? { title: file.title, url: view.data.signedUrl, download: download.data?.signedUrl }
      : { title: file.title, error: "Tài liệu hiện chưa mở được. Vui lòng thử lại." });
  }

  const extra = documents.filter((item) => item.week_number === null);

  return (
    <>
      <div className="week-grid">
        {weeks.map((week) => {
          const assignment = assignments.find((item) => item.week_number === week);
          const files = documents.filter((item) => item.week_number === week);
          const legacyUrl = webUrl(assignment?.pdf_url ?? null);
          return (
            <section className="paper-card week-card" key={week} id={week === 7 ? "bao-cao-tong-ket" : undefined}>
              <p className="eyebrow">{weekLabel(week)}</p>
              <h2>{assignment?.title || (week === 7 ? "Báo cáo thu hoạch" : `Bài tập tuần ${week}`)}</h2>
              {assignment?.description && !assignment.description.startsWith("Chưa có nội dung. Hãy tải") && (
                <p className="description">{assignment.description}</p>
              )}
              {legacyUrl && <FileButton title="Xem PDF bài tập" onOpen={() => openFile({ title: assignment?.title || weekLabel(week), url: legacyUrl })} />}
              {files.map((item) => (
                <div key={item.id} className="document-entry">
                  <FileButton title={item.title} onOpen={() => openFile({ title: item.title, path: item.storage_path })} />
                  {item.description && <p className="description">{item.description}</p>}
                </div>
              ))}
              {!legacyUrl && files.length === 0 && <p className="empty-state">Chưa có PDF được công bố.</p>}
            </section>
          );
        })}
      </div>
      {extra.length > 0 && (
        <section className="extra-documents">
          <h2>Tài liệu bổ sung</h2>
          <div className="paper-card">
            {extra.map((item) => (
              <div key={item.id} className="document-entry">
                <FileButton title={item.title} onOpen={() => openFile({ title: item.title, path: item.storage_path })} />
                {item.description && <p className="description">{item.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
      <dialog ref={dialog} className="pdf-dialog" aria-labelledby="pdf-title" onClose={() => {
        previewRequest.current += 1;
        setPreview(undefined);
      }}>
        <div className="dialog-toolbar">
          <h2 id="pdf-title">{preview?.title}</h2>
          <div className="dialog-actions">
            {preview && "url" in preview && (
              <>
                <a className="button button-outline" href={preview.url} target="_blank" rel="noreferrer">Mở PDF <ArrowUpRight size={15} /></a>
                {preview.download && <a className="button button-outline" href={preview.download}>Tải xuống <Download size={15} /></a>}
              </>
            )}
            <button className="button button-outline close-button" aria-label="Đóng tài liệu" onClick={() => dialog.current?.close()}><X size={19} /></button>
          </div>
        </div>
        {preview && ("url" in preview
          ? <iframe src={preview.url} title={preview.title} />
          : <p className="notice" role="status">{"error" in preview ? preview.error : "Đang mở tài liệu…"}</p>)}
      </dialog>
    </>
  );
}

function FileButton({ title, onOpen }: { title: string; onOpen: () => void }) {
  return (
    <button type="button" className="file-button" onClick={onOpen}>
      <FileText size={18} aria-hidden="true" /><span>{title}</span><ArrowUpRight size={16} aria-hidden="true" />
    </button>
  );
}
