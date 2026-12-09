import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-card dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="font-bold tracking-tight text-foreground hover:text-primary"
          >
            Netlist<span className="text-[#0088ff]">Lab</span>
          </Link>
          <span aria-hidden="true">·</span>
          <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.name}</span>
        </div>

        <nav aria-label="Footer utility links" className="flex flex-wrap items-center gap-5">
          <Link to="/about" className="transition-colors hover:text-foreground">
            About
          </Link>
          <Link to="/contact" className="transition-colors hover:text-foreground">
            Contact
          </Link>
          <Link to="/privacy" className="transition-colors hover:text-foreground">
            Privacy
          </Link>
          <Link to="/terms" className="transition-colors hover:text-foreground">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
