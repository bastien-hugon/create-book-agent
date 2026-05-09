import { Link, useParams } from "react-router-dom";
import { api } from "../api.ts";
import { useFetch } from "../lib/useFetch.ts";
import { ChipList, StatusBadge } from "../components/Status.tsx";
import { CopyField } from "../components/CopyField.tsx";

const KDP_LIMITS = {
  title: 200,
  subtitle: 200,
  description: 4000,
};

export function BookDetail() {
  const { slug = "", bookSlug = "" } = useParams();
  const { data, error, loading } = useFetch(() => api.book(slug, bookSlug), [slug, bookSlug]);

  if (loading) return <p className="text-stone-400">Chargement…</p>;
  if (error) return <p className="text-red-400">Erreur : {error}</p>;
  if (!data || !data.book) return <p className="text-stone-400">Livre introuvable.</p>;

  const book = data.book.data;
  const kdp = data.kdp?.data ?? {};
  const sections = parseSections(data.kdp?.content ?? "");

  const fileUrl = (rel: string) => api.fileUrl(slug, bookSlug, rel);

  return (
    <div>
      <Link to={`/c/${encodeURIComponent(slug)}`} className="text-sm text-stone-500 hover:text-stone-300">
        ← {slug}
      </Link>

      <header className="my-6 flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold text-stone-100">{book.title}</h1>
          {book.subtitle && <p className="text-stone-400 mt-1 italic">{book.subtitle}</p>}
          <p className="text-stone-500 text-sm mt-2">
            {book.author} · {book.language} · {book.trim_size} · {book.paper_type}
            {book.estimated_pages ? ` · ~${book.estimated_pages} pages` : ""}
            {data.book.wordCount ? ` · ${data.book.wordCount.toLocaleString("fr")} mots` : ""}
          </p>
        </div>
        <StatusBadge status={book.status} />
      </header>

      {/* Livrables */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-stone-200 mb-3">Livrables</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <FileTile label="PDF interieur" url={data.paths.pdf ? fileUrl(data.paths.pdf) : null} />
          <FileTile label="EPUB Kindle" url={data.paths.epub ? fileUrl(data.paths.epub) : null} />
          <FileTile label="Cover Kindle (HTML)" url={data.paths.kindleHtml ? fileUrl(data.paths.kindleHtml) : null} />
          <FileTile label="Cover Paperback (PDF)" url={data.paths.paperbackPdf ? fileUrl(data.paths.paperbackPdf) : null} />
        </div>
      </section>

      {/* Couvertures */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-stone-200 mb-3">Couvertures</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CoverPreview
            label="Kindle eBook (1600x2560)"
            png={data.paths.kindlePng ? fileUrl(data.paths.kindlePng) : null}
            html={data.paths.kindleHtml ? fileUrl(data.paths.kindleHtml) : null}
            aspect="aspect-[1600/2560]"
          />
          <CoverPreview
            label="Paperback (back + spine + front)"
            png={data.paths.paperbackPng ? fileUrl(data.paths.paperbackPng) : null}
            html={data.paths.paperbackHtml ? fileUrl(data.paths.paperbackHtml) : null}
            aspect="aspect-[16/9]"
          />
        </div>
      </section>

      {/* KDP fields */}
      <section className="mb-8">
        <h2 className="text-lg font-semibold text-stone-200 mb-3">Champs Amazon KDP</h2>
        <div className="space-y-3">
          <CopyField label="Titre" value={book.title ?? ""} max={KDP_LIMITS.title} />
          {book.subtitle && (
            <CopyField label="Sous-titre" value={book.subtitle} max={KDP_LIMITS.subtitle} />
          )}
          {sections.description && (
            <CopyField
              label="Description"
              value={sections.description}
              max={KDP_LIMITS.description}
              multiline
              html
            />
          )}
          {kdp.keywords?.length > 0 && (
            <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-4">
              <p className="text-sm font-medium text-stone-200 mb-2">
                Keywords ({kdp.keywords.length}/7)
              </p>
              <ChipList items={kdp.keywords} color="amber" />
            </div>
          )}
          {kdp.bisac_categories?.length > 0 && (
            <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-4">
              <p className="text-sm font-medium text-stone-200 mb-2">
                Categories BISAC ({kdp.bisac_categories.length}/2)
              </p>
              <ChipList items={kdp.bisac_categories} color="emerald" />
            </div>
          )}
          {(kdp.price_eur_kindle || kdp.price_eur_paperback) && (
            <div className="grid grid-cols-2 gap-3">
              {kdp.price_eur_kindle && (
                <PriceCard label="Prix Kindle" value={`${kdp.price_eur_kindle} EUR`} />
              )}
              {kdp.price_eur_paperback && (
                <PriceCard label="Prix Poche" value={`${kdp.price_eur_paperback} EUR`} />
              )}
            </div>
          )}
        </div>
      </section>

      {/* Frontmatter raw */}
      <section className="mb-8">
        <details className="rounded-lg border border-stone-800 bg-stone-900/50">
          <summary className="px-4 py-2 cursor-pointer text-sm text-stone-300">
            Frontmatter brut (book.md + kdp.md)
          </summary>
          <pre className="text-xs text-stone-300 p-4 overflow-auto">
{JSON.stringify({ book, kdp }, null, 2)}
          </pre>
        </details>
      </section>
    </div>
  );
}

function FileTile({ label, url }: { label: string; url: string | null }) {
  if (!url) {
    return (
      <div className="rounded-lg border border-dashed border-stone-800 bg-stone-900/30 p-3 text-stone-600 text-sm">
        {label}
        <p className="text-xs mt-1">non genere</p>
      </div>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="rounded-lg border border-stone-800 bg-stone-900/50 p-3 text-sm text-stone-200 hover:border-amber-700/60 hover:bg-stone-900 transition block"
    >
      <div className="font-medium">{label}</div>
      <div className="text-xs text-amber-300 mt-1">Ouvrir →</div>
    </a>
  );
}

function CoverPreview({
  label,
  png,
  html,
  aspect,
}: {
  label: string;
  png: string | null;
  html: string | null;
  aspect: string;
}) {
  return (
    <div className="rounded-lg border border-stone-800 bg-stone-900/50 overflow-hidden">
      <div className="px-4 py-2 border-b border-stone-800 flex items-center justify-between">
        <span className="text-sm font-medium text-stone-200">{label}</span>
        {html && (
          <a href={html} target="_blank" rel="noreferrer" className="text-xs text-amber-300 hover:text-amber-200">
            Ouvrir HTML →
          </a>
        )}
      </div>
      {png ? (
        <img src={png} alt={label} className={`w-full ${aspect} object-contain bg-stone-950`} />
      ) : (
        <div className={`w-full ${aspect} bg-stone-950 flex items-center justify-center text-stone-600 text-sm`}>
          PNG non capture
        </div>
      )}
    </div>
  );
}

function PriceCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-stone-800 bg-stone-900/50 p-3">
      <p className="text-xs text-stone-500 uppercase tracking-wider">{label}</p>
      <p className="text-xl font-semibold text-stone-100 mt-1">{value}</p>
    </div>
  );
}

function parseSections(md: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!md) return out;
  const lines = md.split(/\r?\n/);
  let currentKey: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    if (currentKey) out[currentKey] = buf.join("\n").trim();
  };
  for (const line of lines) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      flush();
      const heading = m[1].toLowerCase();
      if (heading.startsWith("titre")) currentKey = "title";
      else if (heading.startsWith("sous-titre") || heading.startsWith("sous titre")) currentKey = "subtitle";
      else if (heading.startsWith("description")) currentKey = "description";
      else if (heading.startsWith("bullet")) currentKey = "bullets";
      else currentKey = heading;
      buf = [];
    } else if (currentKey) {
      buf.push(line);
    }
  }
  flush();
  return out;
}
