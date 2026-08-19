"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";

type StoredFile = {
  id: number;
  name: string;
  size: number;
  blob_url: string;
  created_at: string;
};

const serial = (id: number) => `PKG-${String(id).padStart(4, "0")}`;

function prettySize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function FilesBay() {
  const [items, setItems] = useState<StoredFile[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/files")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setItems(data))
      .catch(() => setError("Couldn't load files. Refresh to retry."))
      .finally(() => setLoaded(true));
  }, []);

  async function send(list: FileList | null) {
    if (!list?.length || busy) return;
    setError("");

    for (const file of Array.from(list)) {
      setBusy(file.name);
      try {
        // Straight to Blob storage, then tell our own API about it.
        const blob = await upload(file.name, file, {
          access: "public",
          handleUploadUrl: "/api/files/upload",
          multipart: file.size > 20 * 1024 * 1024,
        });

        const res = await fetch("/api/files", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, size: file.size, url: blob.url }),
        });
        if (!res.ok) throw new Error("Saved the file but couldn't record it");

        const row: StoredFile = await res.json();
        setItems((prev) => [row, ...prev]);
      } catch (err) {
        setError(err instanceof Error ? err.message : `Couldn't upload ${file.name}.`);
      }
    }

    setBusy("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function remove(id: number) {
    setItems((prev) => prev.filter((f) => f.id !== id));
    await fetch(`/api/files/${id}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <section aria-labelledby="files-title">
      <div className="bay-header">
        <h2 className="bay-title" id="files-title">
          Parcels
        </h2>
        <span className="bay-count">{items.length} stored</span>
      </div>

      {error && <div className="error-note">{error}</div>}

      <div
        className={`dropzone${dragging ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          send(e.dataTransfer.files);
        }}
      >
        <div className="dropzone-label">
          {busy ? `Stowing ${busy}` : "Drop anything here"}
        </div>
        <div className="dropzone-sub">Zip, images, docs — any file</div>
        <button
          className="btn"
          type="button"
          disabled={!!busy}
          onClick={() => inputRef.current?.click()}
        >
          Choose file
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => send(e.target.files)}
        />
      </div>

      <div className="stack">
        {loaded && items.length === 0 && (
          <div className="empty">No parcels yet — drop a file above.</div>
        )}
        {items.map((f) => (
          <article className="card" key={f.id}>
            <span className="serial">{serial(f.id)}</span>
            <div className="card-main">
              <span className="card-title">{f.name}</span>
              <div className="card-sub">
                {prettySize(f.size)} · {f.created_at.slice(0, 10)}
              </div>
            </div>
            <div className="card-actions">
              <a
                className="icon-btn"
                href={`${f.blob_url}?download=1`}
                target="_blank"
                rel="noreferrer"
              >
                Get
              </a>
              <button
                className="icon-btn danger"
                onClick={() => remove(f.id)}
                aria-label={`Delete ${f.name}`}
              >
                Del
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
