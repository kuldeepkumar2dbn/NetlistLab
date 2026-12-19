import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-bold tracking-tight text-foreground transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]"
          >
            <img
              src="/netlistlab-logo.png"
              alt=""
              className="h-6 w-6 shrink-0 object-contain"
              aria-hidden="true"
            />
            <span>
              Netlist<span className="text-[#DC2626] dark:text-[#F43F5E]">Lab</span>
            </span>
          </Link>
          <span aria-hidden="true">·</span>
          <span>&copy; {new Date().getFullYear()} {SITE_CONFIG.name}</span>
        </div>

        <nav aria-label="Footer utility links" className="flex flex-wrap items-center gap-5">
          <Link to="/opportunities/post" className="font-medium text-[#0069FD] transition-colors hover:underline dark:text-[#60A5FA]">
            For Companies
          </Link>
          <Link to="/about" className="transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]">
            About
          </Link>
          <Link to="/contact" className="transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]">
            Contact
          </Link>
          <Link to="/privacy" className="transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]">
            Privacy Policy
          </Link>
          <Link to="/terms" className="transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]">
            Terms &amp; Conditions
          </Link>
        </nav>
      </div>
    </footer>
  );
}
