import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <Link to="/" className="flex items-center gap-2 text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-white">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold tracking-tight">Project Showcase</span>
            </Link>
            <p className="text-sm text-slate-500">Every Build Deserves a Showcase.</p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-slate-600">
            <Link to="/projects" className="hover:text-slate-900">
              Explore Projects
            </Link>
            <Link to="/categories" className="hover:text-slate-900">
              Categories
            </Link>
            <Link to="/submit-project" className="hover:text-slate-900">
              Submit Project
            </Link>
            <Link to="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-500">
          &copy; {new Date().getFullYear()} Universal Project Showcase Platform. Built with security-first architecture.
        </div>
      </div>
    </footer>
  );
}
