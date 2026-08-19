"use client";

import { useEffect, useRef, useState } from "react";

type Link = {
  id: number;
  url: string;
  title: string;
  note: string;
  created_at: string;
};

const serial = (id: number) => `LNK-${String(id).padStart(4, "0")}`;

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export default function LinksBay() {
  const [items, setItems] = useState<Link[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const urlRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/links")
      .then((r) => r.json())
      .then((data) => Array.isArray(data) && setItems(data))
      .catch(() => setError("Couldn't load links. Refresh to retry."))
      .finally(() => setLoaded(true));
  }, []);

  async function save() {
    const url = urlRef.current?.value.trim();
    if (!url || saving) return;
    setSaving(true);
    setError("");

    const res = await fetch("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        title: titleRef.current?.value ?? "",
        note: noteRef.current?.value ?? "",
      }),
    }).catch(() => null);

    if (res?.ok) {
      const row: Link = await res.json();
      setItems((prev) => [row, ...prev]);
      [urlRef, titleRef, noteRef].forEach((r) => {
        if (r.current) r.current.value = "";
      });
      urlRef.current?.focus();
    } else {
      const body = await res?.json().catch(() => null);
      setError(body?.error ?? "Couldn't save that link.");
    }
    setSaving(false);
  }

  async function remove(id: number) {
    setItems((prev) => prev.filter((l) => l.id !== id));
    await fetch(`/api/links/${id}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <section aria-labelledby="links-title">
      <div className="bay-header">
        <h2 className="bay-title" id="links-title">
          Links
        </h2>
        <span className="bay-count">{items.length} filed</span>
      </div>

      {error && <div className="error-note">{error}</div>}

      <form
        className="quick-add"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          ref={urlRef}
          placeholder="https:// paste a link"
          aria-label="Link URL"
          autoComplete="off"
        />
        <input
          ref={titleRef}
          placeholder="Title (optional)"
          aria-label="Link title"
          autoComplete="off"
        />
        <input
          ref={noteRef}
          placeholder="Note (optional)"
          aria-label="Link note"
          autoComplete="off"
        />
        <div className="quick-add-row">
          <button className="btn" type="submit" disabled={saving}>
            {saving ? "Filing…" : "File link"}
          </button>
        </div>
      </form>

      <div className="stack">
        {loaded && items.length === 0 && (
          <div className="empty">Bay empty — paste your first link above.</div>
        )}
        {items.map((l) => (
          <article className="card" key={l.id}>
            <span className="serial">{serial(l.id)}</span>
            <div className="card-main">
              <a
                className="card-title"
                href={l.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                {l.title || host(l.url)}
              </a>
              <div className="card-sub">{l.url}</div>
              {l.note && <div className="card-note">{l.note}</div>}
            </div>
            <div className="card-actions">
              <button
                className="icon-btn danger"
                onClick={() => remove(l.id)}
                aria-label={`Delete ${l.title || l.url}`}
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
