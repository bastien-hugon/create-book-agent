import { Link, useParams } from "react-router-dom";
import { api, type BookSummary } from "../api.ts";
import { useFetch } from "../lib/useFetch.ts";
import { ChipList, StatusBadge } from "../components/Status.tsx";
import { useState } from "react";

type Tab = "ideas" | "writing" | "ready" | "published";

export function Collection() {
  const { slug = "" } = useParams();
  const { data, error, loading } = useFetch(() => api.collection(slug), [slug]);
  const [tab, setTab] = useState<Tab>("writing");

  if (loading) return <p className="text-stone-400">Chargement…</p>;
  if (error) return <p className="text-red-400">Erreur : {error}</p>;
  if (!data) return null;

  const persona = data.persona?.data ?? {};
  const booksByStatus: Record<Tab, BookSummary[]> = {
    ideas: [],
    writing: [],
    ready: [],
    published: [],
  };
  for (const b of data.books) {
    const s = (b.data?.status ?? "draft") as Tab | "draft";
    if (s === "writing" || s === "ready" || s === "published") booksByStatus[s].push(b);
    else booksByStatus.writing.push(b); // draft -> writing tab as "in progress"
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "ideas", label: "Idees", count: data.ideas.length },
    { key: "writing", label: "En cours", count: booksByStatus.writing.length },
    { key: "ready", label: "Prets", count: booksByStatus.ready.length },
    { key: "published", label: "Publies", count: booksByStatus.published.length },
  ];

  return (
    <div>
      <Link to="/" className="text-sm text-stone-500 hover:text-stone-300">
        ← Collections
      </Link>

      <header className="my-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <h1 className="text-3xl font-semibold text-stone-100">{persona.name ?? slug}</h1>
          <p className="text-stone-400 mt-1 text-sm">{slug}</p>
          {persona.niche && <p className="text-stone-300 mt-3">{persona.niche}</p>}
          {persona.target_audience && (
            <p className="text-stone-400 text-sm mt-1">
              <span className="font-medium text-stone-300">Public : </span>
              {persona.target_audience}
            </p>
          )}
          <div className="mt-4 space-y-2">
            {persona.tone && (
              <div className="text-sm text-stone-400">
                <span className="text-stone-300 font-medium">Ton : </span>
                {persona.tone}
              </div>
            )}
            {persona.themes?.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-stone-300 font-medium">Themes :</span>
                <ChipList items={persona.themes} />
              </div>
            )}
            {persona.amazon_url && (
              <a
                href={persona.amazon_url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-amber-300 hover:text-amber-200"
              >
                Author Central →
              </a>
            )}
          </div>
        </div>

        {persona.palette && (
          <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-4">
            <p className="text-xs text-stone-500 uppercase tracking-wider mb-2">Palette</p>
            <div className="flex gap-2">
              {Object.entries(persona.palette).map(([k, v]) => (
                <div key={k} className="flex-1 text-center">
                  <div
                    className="w-full h-12 rounded border border-stone-700"
                    style={{ background: v as string }}
                  />
                  <p className="text-[10px] text-stone-500 mt-1">{k}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      <nav className="border-b border-stone-800 flex gap-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
              tab === t.key
                ? "border-amber-400 text-amber-200"
                : "border-transparent text-stone-400 hover:text-stone-200"
            }`}
          >
            {t.label}{" "}
            <span className="ml-1 text-stone-500">{t.count}</span>
          </button>
        ))}
      </nav>

      <section className="mt-6">
        {tab === "ideas" ? (
          data.ideas.length === 0 ? (
            <p className="text-stone-500 text-sm">
              Aucune idee. Lance <code className="text-amber-200">/ideation {slug}</code>.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.ideas.map((idea) => (
                <li
                  key={idea.file}
                  className="rounded-lg border border-stone-800 bg-stone-900/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-medium text-stone-100">
                        {firstHeading(idea.content) ?? idea.file}
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">{idea.file}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-stone-400">
                      {idea.data?.alignment_score && (
                        <span>★ {idea.data.alignment_score}/10</span>
                      )}
                      {idea.data?.competition && <span>· {idea.data.competition}</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : (
          <BookGrid slug={slug} books={booksByStatus[tab]} />
        )}
      </section>
    </div>
  );
}

function BookGrid({ slug, books }: { slug: string; books: BookSummary[] }) {
  if (books.length === 0) {
    return <p className="text-stone-500 text-sm">Aucun livre dans cet etat.</p>;
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {books.map((b) => (
        <Link
          key={b.slug}
          to={`/c/${encodeURIComponent(slug)}/b/${encodeURIComponent(b.slug)}`}
          className="rounded-xl border border-stone-800 bg-stone-900/50 p-4 hover:border-amber-700/60 hover:bg-stone-900 transition"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-medium text-stone-100 truncate">{b.data?.title ?? b.slug}</h3>
              {b.data?.subtitle && (
                <p className="text-sm text-stone-400 mt-0.5 line-clamp-2">{b.data.subtitle}</p>
              )}
            </div>
            <StatusBadge status={b.data?.status} />
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-stone-500">
            <span className={b.hasPdf ? "text-emerald-300" : "text-stone-600"}>PDF</span>
            <span>·</span>
            <span className={b.hasEpub ? "text-emerald-300" : "text-stone-600"}>EPUB</span>
            <span>·</span>
            <span className={b.hasCovers ? "text-emerald-300" : "text-stone-600"}>Covers</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

function firstHeading(md: string): string | null {
  const m = md.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : null;
}
