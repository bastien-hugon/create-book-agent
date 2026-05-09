import { Link } from "react-router-dom";
import { api } from "../api.ts";
import { useFetch } from "../lib/useFetch.ts";

export function Home() {
  const { data, error, loading } = useFetch(() => api.collections());

  if (loading) return <p className="text-stone-400">Chargement…</p>;
  if (error) return <p className="text-red-400">Erreur : {error}</p>;
  if (!data) return null;

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-3xl font-semibold text-stone-100">Collections</h1>
        <p className="text-stone-400 mt-1">
          {data.personas.length} persona{data.personas.length > 1 ? "s" : ""} d'auteur.
        </p>
      </header>

      {data.personas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-700 bg-stone-900/40 p-10 text-center">
          <p className="text-stone-300 mb-2">Aucune collection pour l'instant.</p>
          <p className="text-stone-500 text-sm">
            Lance Claude Code et execute <code className="text-amber-200">/persona</code> pour creer un auteur.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.personas.map((p) => (
            <Link
              key={p.slug}
              to={`/c/${encodeURIComponent(p.slug)}`}
              className="block rounded-xl border border-stone-800 bg-stone-900/50 p-5 hover:border-amber-700/60 hover:bg-stone-900 transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-stone-100">
                    {p.data?.name ?? p.slug}
                  </h2>
                  <p className="text-sm text-stone-400 mt-0.5">{p.slug}</p>
                </div>
                <div className="text-right text-xs text-stone-400">
                  <div>{p.booksCount} livre{p.booksCount > 1 ? "s" : ""}</div>
                  <div>{p.ideasCount} idee{p.ideasCount > 1 ? "s" : ""}</div>
                </div>
              </div>
              {p.data?.niche && (
                <p className="text-sm text-stone-300 mt-3 line-clamp-2">{p.data.niche}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
