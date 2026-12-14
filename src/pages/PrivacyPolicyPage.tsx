import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Badge, Card } from '../components/ui';
import { LEGAL_CONFIG } from '../lib/legal-config';

const PRIVACY_SECTIONS = [
  { id: 'information-we-collect', title: '1. Information We Collect' },
  { id: 'how-we-use-information', title: '2. How We Use Information' },
  { id: 'infrastructure-and-embeds', title: '3. Infrastructure Providers & Third-Party Embeds' },
  { id: 'cookies-and-storage', title: '4. Cookies & Local Storage' },
  { id: 'visibility-retention-rights', title: '5. Public Visibility, Retention & Your Rights' },
  { id: 'security-and-updates', title: '6. Security & Policy Updates' },
];

export function PrivacyPolicyPage() {
  useEffect(() => {
    document.title = `Privacy Policy | ${LEGAL_CONFIG.PLATFORM_NAME}`;
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" className="gap-1">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Legal & Privacy
          </Badge>
          <span className="rounded-md border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] text-muted">
            Last Updated: {LEGAL_CONFIG.LAST_UPDATED}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed text-foreground-secondary">
          This Privacy Policy explains how {LEGAL_CONFIG.PLATFORM_NAME} collects, uses, stores, and
          protects your information when you browse, sign in, or publish engineering builds.
        </p>
      </div>

      {/* Table of Contents */}
      <Card padding="md" className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Table of Contents
        </p>
        <nav aria-label="Privacy policy sections" className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {PRIVACY_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              {section.title}
            </a>
          ))}
        </nav>
      </Card>

      {/* Sections */}
      <div className="mt-8 space-y-6">
        <Card padding="lg" id="information-we-collect" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">1. Information We Collect</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground-secondary">
            <li>
              <strong className="text-foreground">Account Data:</strong> Your name, email address,
              and profile avatar received when you sign in via Google OAuth (managed through
              Supabase Auth), along with optional profile fields such as username, institute, bio,
              and portfolio links.
            </li>
            <li>
              <strong className="text-foreground">User-Submitted Project Content:</strong> Project
              titles, summaries, descriptions, code snippets, circuit diagrams/schematics, Bill of
              Materials (BOM) tables, images, and project demo videos (up to{' '}
              {LEGAL_CONFIG.MAX_VIDEO_SIZE_LABEL}) stored on Cloudflare R2 and Supabase.
            </li>
            <li>
              <strong className="text-foreground">Technical & Security Logs:</strong> Basic
              request metadata, upload magic-byte/security scan events, and error diagnostics used to
              keep {LEGAL_CONFIG.PLATFORM_NAME} reliable and secure.
            </li>
          </ul>
        </Card>

        <Card padding="lg" id="how-we-use-information" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">2. How We Use Information</h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            We use collected information strictly to operate and improve {LEGAL_CONFIG.PLATFORM_NAME},
            including:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground-secondary">
            <li>Authenticating your account and maintaining secure user sessions.</li>
            <li>Displaying public creator profiles, technical discussions, and project showcases.</li>
            <li>
              Moderating content, running automated upload validation, and preventing malicious
              files or accidental secret/API-key leaks.
            </li>
            <li>Operating community Q&amp;A, replications, and featured project listings.</li>
          </ul>
        </Card>

        <Card padding="lg" id="infrastructure-and-embeds" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            3. Infrastructure Providers & Third-Party Embeds
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            {LEGAL_CONFIG.PLATFORM_NAME} relies on trusted infrastructure providers to run the
            platform: <strong className="text-foreground">Supabase</strong> (database and
            authentication), <strong className="text-foreground">Cloudflare R2</strong> (media
            object storage), and <strong className="text-foreground">Vercel</strong> (application
            hosting and edge delivery).
          </p>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            When you view or launch optional third-party interactive embeds (such as{' '}
            <strong className="text-foreground">Wokwi</strong>,{' '}
            <strong className="text-foreground">Tinkercad</strong>,{' '}
            <strong className="text-foreground">CircuitVerse</strong>,{' '}
            <strong className="text-foreground">YouTube / Shorts</strong>,{' '}
            <strong className="text-foreground">Loom</strong>, or{' '}
            <strong className="text-foreground">Vimeo</strong>), those embedded players are governed
            by their respective providers&apos; privacy policies.
          </p>
        </Card>

        <Card padding="lg" id="cookies-and-storage" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">4. Cookies & Local Storage</h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            We use essential authentication session tokens/cookies required for Google OAuth sign-in
            and CSRF/PKCE protection. We also use browser <code className="font-mono text-xs">localStorage</code>{' '}
            entries to remember your UI preferences—such as Light, Dark, Cobalt, or System theme
            settings—and local draft/notification state.
          </p>
        </Card>

        <Card padding="lg" id="visibility-retention-rights" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            5. Public Visibility, Retention & Your Rights
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            Published projects, schematics, BOMs, community posts, and demo videos are publicly
            visible to anyone visiting {LEGAL_CONFIG.PLATFORM_NAME}. Do not include private
            credentials or sensitive personal information in public project descriptions.
          </p>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            You can edit or delete your own published projects and associated media at any time from
            your profile or dashboard. To request full account deletion or export/removal of your
            personal data, email{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.CONTACT_EMAIL}`}
              className="font-medium text-primary hover:underline"
            >
              {LEGAL_CONFIG.CONTACT_EMAIL}
            </a>
            .
          </p>
        </Card>

        <Card padding="lg" id="security-and-updates" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">6. Security & Policy Updates</h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            We implement reasonable technical safeguards including database Row-Level Security (RLS),
            encrypted HTTPS transport, strict Content Security Policy headers, and automated binary
            magic-byte upload validation. We may update this Privacy Policy periodically; any changes
            will be posted on this page with an updated &ldquo;Last Updated&rdquo; date.
          </p>
          <p className="pt-2 text-xs text-muted">
            Also review our{' '}
            <Link to="/terms" className="font-medium text-primary hover:underline">
              Terms &amp; Conditions
            </Link>
            .
          </p>
        </Card>
      </div>
    </div>
  );
}
