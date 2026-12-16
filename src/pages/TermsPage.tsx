import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { Badge, Card } from '../components/ui';
import { LEGAL_CONFIG } from '../lib/legal-config';

const TERMS_SECTIONS = [
  { id: 'acceptance-and-accounts', title: '1. Acceptance of Terms & Accounts' },
  { id: 'ip-and-license', title: '2. Intellectual Property & Content License' },
  { id: 'acceptable-use-uploads', title: '3. Acceptable Use & Upload Rules' },
  { id: 'hardware-disclaimer', title: '4. Hardware & Electrical Prototyping Disclaimer' },
  { id: 'moderation-enforcement', title: '5. Moderation, Removal & Enforcement' },
  { id: 'liability-and-contact', title: '6. Disclaimers, Limitation of Liability & Contact' },
];

export function TermsPage() {
  useEffect(() => {
    document.title = `Terms & Conditions | ${LEGAL_CONFIG.PLATFORM_NAME}`;
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" className="gap-1">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Legal & Terms
          </Badge>
          <span className="rounded-md border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] text-muted">
            Last Updated: {LEGAL_CONFIG.LAST_UPDATED}
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm leading-relaxed text-foreground-secondary">
          These Terms &amp; Conditions govern your access to and use of {LEGAL_CONFIG.PLATFORM_NAME}
          , including publishing projects, uploading media, and participating in community
          discussions.
        </p>
      </div>

      {/* Table of Contents */}
      <Card padding="md" className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Table of Contents
        </p>
        <nav aria-label="Terms sections" className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {TERMS_SECTIONS.map((section) => (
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
        <Card padding="lg" id="acceptance-and-accounts" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            1. Acceptance of Terms & Accounts
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            By accessing {LEGAL_CONFIG.PLATFORM_NAME} or signing in via Google OAuth, you agree to
            be bound by these Terms &amp; Conditions. You are responsible for all activity occurring
            under your account and must keep your credentials secure. Impersonating other builders,
            organizations, or institutions, as well as automated scraping or abuse of platform APIs,
            is strictly prohibited.
          </p>
        </Card>

        <Card padding="lg" id="ip-and-license" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            2. Intellectual Property & Content License
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            You retain full ownership of your original source code, schematics, PCB/CAD files, Bills
            of Materials (BOMs), images, and demo videos. By publishing content on{' '}
            {LEGAL_CONFIG.PLATFORM_NAME}, you grant {LEGAL_CONFIG.PLATFORM_NAME} a non-exclusive,
            worldwide, royalty-free license to host, display, stream, and showcase your public project
            across the platform.
          </p>
        </Card>

        <Card padding="lg" id="acceptable-use-uploads" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            3. Acceptable Use & Upload Rules
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            All direct uploads (including MP4/WebM demo videos up to{' '}
            {LEGAL_CONFIG.MAX_VIDEO_SIZE_LABEL}, cover images, and schematics) and external embeds
            must comply with the following rules. You may not upload or share:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground-secondary">
            <li>Malware, ransomware, or polyglot/executable payloads disguised as media files.</li>
            <li>Copyrighted material, proprietary firmware, or media you do not have permission to share.</li>
            <li>Leaked private API keys, tokens, passwords, or personal credentials.</li>
            <li>Spam, deceptive links, or unlawful, abusive, or harmful content.</li>
          </ul>
        </Card>

        <Card padding="lg" id="hardware-disclaimer" className="scroll-mt-24 space-y-3 border-[#DC2626]/30 dark:border-[#F43F5E]/35">
          <h2 className="text-lg font-bold text-foreground">
            4. Hardware & Electrical Prototyping Disclaimer
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            Circuits, schematics, firmware, robotics builds, high-voltage or mains-power designs,
            battery circuits, and BOMs shared by users on {LEGAL_CONFIG.PLATFORM_NAME} are provided
            for educational and informational purposes only. Builders must independently verify
            electrical ratings, thermal limits, safety isolation, fuses, and local regulations
            before constructing or energizing physical hardware.
          </p>
        </Card>

        <Card padding="lg" id="moderation-enforcement" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            5. Moderation, Removal & Enforcement
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            {LEGAL_CONFIG.PLATFORM_NAME} reserves the right to review, flag, unfeature, or remove
            any project, comment, or uploaded file that violates these Terms &amp; Conditions or
            fails automated security validation, and to suspend accounts for repeated or severe
            violations.
          </p>
        </Card>

        <Card padding="lg" id="liability-and-contact" className="scroll-mt-24 space-y-3">
          <h2 className="text-lg font-bold text-foreground">
            6. Disclaimers, Limitation of Liability & Contact
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            {LEGAL_CONFIG.PLATFORM_NAME} is provided on an &ldquo;as-is&rdquo; and
            &ldquo;as-available&rdquo; basis without warranties of any kind. To the fullest extent
            permitted by law, {LEGAL_CONFIG.PLATFORM_NAME} shall not be liable for any indirect,
            incidental, or consequential damages arising from your use of the platform or replication
            of community-submitted designs.
          </p>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            These terms are governed by {LEGAL_CONFIG.GOVERNING_LAW}. For copyright/takedown notices
            or legal inquiries, contact{' '}
            <a
              href={`mailto:${LEGAL_CONFIG.CONTACT_EMAIL}`}
              className="font-medium text-primary hover:underline"
            >
              {LEGAL_CONFIG.CONTACT_EMAIL}
            </a>
            .
          </p>
          <p className="pt-2 text-xs text-muted">
            Also review our{' '}
            <Link to="/privacy" className="font-medium text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </Card>
      </div>
    </div>
  );
}
