import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

export function App() {
  const loc = useLocation();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-stone-800 bg-stone-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <Link to="/" className="font-semibold tracking-tight text-amber-200">
            Create Book Agent
          </Link>
          <nav className="text-sm text-stone-400 flex gap-4">
            <NavLink
              to="/"
              className={({ isActive }) =>
                isActive && loc.pathname === "/" ? "text-amber-200" : "hover:text-stone-100"
              }
            >
              Collections
            </NavLink>
            <button
              onClick={() => location.reload()}
              className="hover:text-stone-100"
              title="Rafraichir (F5)"
            >
              ↻ Reload
            </button>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Outlet />
        </div>
      </main>
      <footer className="border-t border-stone-800 text-stone-500 text-xs">
        <div className="max-w-6xl mx-auto px-6 py-3">
          Read-only monitoring. Pour modifier un livre, edite directement les .md sur disque.
        </div>
      </footer>
    </div>
  );
}
