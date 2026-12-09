"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, ExternalLink, FileText, ImageIcon, RotateCcw, Trash2, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { callAI, aiErrorText } from "@/lib/ai";
import { deleteDocument } from "@/app/app/actions";
import { fmtDate } from "@/lib/format";
import type { Doc } from "@/lib/types";
import { Badge, Button, EmptyState, Spinner, cx } from "./ui";

const OK_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX = 10 * 1024 * 1024;

/** Shrinks photos to 1600px JPEG: cheaper to read, faster to upload. */
async function shrinkImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

export function DocsBoard({ childId, docs, family }: { childId: string; docs: Doc[]; family: boolean }) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [working, setWorking] = useState<Set<string>>(new Set());
  const [, start] = useTransition();

  async function extract(id: string) {
    setWorking((w) => new Set(w).add(id));
    const r = await callAI("extract_document", { document_id: id });
    if (!r.ok) setMsg(aiErrorText(r.error, d));
    setWorking((w) => {
      const n = new Set(w);
      n.delete(id);
      return n;
    });
    router.refresh();
  }

  async function onFile(file: File) {
    setMsg(null);
    if (!OK_TYPES.includes(file.type)) return setMsg(d.docs.badType);
    const blob = await shrinkImage(file);
    if (blob.size > MAX) return setMsg(d.docs.tooBig);
    setBusy(d.docs.uploading);
    const supabase = supabaseBrowser();
    const { data: u } = await supabase.auth.getUser();
    const isPdf = file.type === "application/pdf";
    const mime = isPdf ? "application/pdf" : blob.type || file.type;
    const ext = isPdf ? "pdf" : mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const path = `${childId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("documents").upload(path, blob, { contentType: mime, upsert: false });
    if (up.error) {
      setBusy(null);
      return setMsg(d.common.error);
    }
    const title = file.name.replace(/\.[^.]+$/, "").slice(0, 200) || "Document";
    const { data, error } = await supabase
      .from("documents")
      .insert({ child_id: childId, uploaded_by: u.user?.id, title, file_path: path, mime, size_bytes: blob.size })
      .select("id")
      .single();
    if (error || !data) {
      setBusy(null);
      return setMsg(d.common.error);
    }
    setBusy(d.docs.processing);
    router.refresh();
    await extract(data.id);
    setBusy(null);
  }

  async function openFile(doc: Doc) {
    const { data } = await supabaseBrowser().storage.from("documents").createSignedUrl(doc.file_path, 300);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-col gap-5">
      {family ? (
        <div
          className="flex flex-col items-start gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-line-strong bg-surface/60 p-5 sm:flex-row sm:items-center sm:justify-between"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) onFile(f);
          }}
        >
          <div>
            <p className="font-medium text-ink">{d.docs.upload}</p>
            <p className="text-sm text-ink-3">{d.docs.uploadHint}</p>
          </div>
          <input
            ref={input}
            type="file"
            accept={OK_TYPES.join(",")}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
          <Button onClick={() => input.current?.click()} loading={!!busy}>
            {!busy ? <Upload className="size-4" aria-hidden /> : null}
            {busy ?? d.docs.upload}
          </Button>
        </div>
      ) : null}
      {msg ? (
        <p className="text-sm text-ink-3" role="status">
          {msg}
        </p>
      ) : null}
      <p className="text-sm text-ink-3">{d.docs.note}</p>

      {docs.length ? (
        <div className="flex flex-col gap-3">
          {docs.map((doc) => {
            const isWorking = working.has(doc.id) || doc.status === "processing";
            const typeLabel = d.docs.types[doc.doc_type as keyof typeof d.docs.types] ?? d.docs.types.other;
            return (
              <article key={doc.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-soft text-sky">
                    {doc.mime === "application/pdf" ? <FileText className="size-5" aria-hidden /> : <ImageIcon className="size-5" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge tone="sky">{typeLabel}</Badge>
                      {doc.issued_on ? <span className="text-ink-3">{fmtDate(doc.issued_on, locale, { year: "numeric" })}</span> : null}
                      {doc.issuer ? <span className="text-ink-3">· {doc.issuer}</span> : null}
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug">{doc.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openFile(doc)}>
                      <ExternalLink className="size-4" aria-hidden /> {d.docs.openFile}
                    </Button>
                    {family ? (
                      <button
                        onClick={() => confirm(d.common.confirmDelete) && start(() => deleteDocument(doc.id))}
                        className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
                        aria-label={d.common.delete}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {isWorking ? (
                  <p className="mt-4 flex items-center gap-2 text-[15px] text-ink-2">
                    <Spinner /> {d.docs.processing}
                  </p>
                ) : doc.status === "failed" || doc.status === "uploaded" ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <p className="text-[15px] text-ink-3">{d.docs.failed}</p>
                    {family ? (
                      <Button variant="secondary" size="sm" onClick={() => extract(doc.id)}>
                        <RotateCcw className="size-4" aria-hidden /> {d.docs.retry}
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-4">
                    {doc.summary ? <p className="text-[15.5px] text-ink">{doc.summary}</p> : null}
                    <div className="grid gap-4 md:grid-cols-2">
                      {doc.key_points?.length ? (
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-ink-3">{d.docs.keyPoints}</h4>
                          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[15px] text-ink-2 marker:text-ink-3">
                            {doc.key_points.map((k, i) => (
                              <li key={i}>{k}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {doc.action_items?.length ? (
                        <div>
                          <h4 className="text-sm font-semibold uppercase tracking-wide text-ink-3">{d.docs.actions}</h4>
                          <ul className="mt-2 flex flex-col gap-1.5 text-[15px] text-ink-2">
                            {doc.action_items.map((k, i) => (
                              <li key={i} className="flex gap-2">
                                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" />
                                {k}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                    {doc.next_review ? (
                      <p className={cx("flex items-center gap-2 text-sm text-ink-2")}>
                        <CalendarClock className="size-4 text-clay" aria-hidden />
                        {d.docs.nextReview}: {fmtDate(doc.next_review, locale, { year: "numeric" })}
                      </p>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState text={d.docs.empty} />
      )}
    </div>
  );
}
