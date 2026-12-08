import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../../config/site';
import { Logo } from '../ui';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <Link to="/" aria-label={`${SITE_CONFIG.name} Home`}>
              <Logo />
            </Link>
            <p className="text-sm text-muted">{SITE_CONFIG.tagline}</p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-foreground-secondary">
            <Link to="/projects" className="hover:text-foreground">
              Explore Projects
            </Link>
            <Link to="/roadmaps" className="hover:text-foreground">
              Roadmaps
            </Link>
            <Link to="/ideas" className="hover:text-foreground">
              Project Ideas
            </Link>
            <Link to="/teams" className="hover:text-foreground">
              Teams
            </Link>
            <Link to="/mentors" className="hover:text-foreground">
              Mentors
            </Link>
            <Link to="/opportunities" className="hover:text-foreground">
              Opportunities
            </Link>
            <Link to="/categories" className="hover:text-foreground">
              Categories
            </Link>
            <Link to="/submit-project" className="hover:text-foreground">
              Submit Project
            </Link>
            <Link to="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-xs text-muted">
          &copy; {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
