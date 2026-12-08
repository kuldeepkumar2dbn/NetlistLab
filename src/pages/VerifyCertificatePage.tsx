import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2, XCircle } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface CertificateRecord {
  verification_code: string;
  title: string;
  category_label: string;
  scope_note: string;
  is_revoked: boolean;
  issued_at: string;
  recipient?: { display_name: string; username: string } | null;
}

export function VerifyCertificatePage() {
  const { code = '' } = useParams<{ code: string }>();
  const [cert, setCert] = useState<CertificateRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !code) {
      setLoading(false);
      return;
    }

    supabase
      .from('certificates')
      .select('verification_code, title, category_label, scope_note, is_revoked, issued_at, profiles!certificates_recipient_id_fkey(display_name, username)')
      .eq('verification_code', code.toUpperCase())
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          const rec = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
          setCert({
            verification_code: data.verification_code as string,
            title: data.title as string,
            category_label: data.category_label as string,
            scope_note: data.scope_note as string,
            is_revoked: Boolean(data.is_revoked),
            issued_at: data.issued_at as string,
            recipient: rec ? { display_name: rec.display_name as string, username: rec.username as string } : null,
          });
        }
        setLoading(false);
      });
  }, [code]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <EmptyState
          icon={<Award className="h-6 w-6" />}
          title="Certificate record not found"
          description={
            isSupabaseConfigured
              ? `No certificate matches verification code "${code.toUpperCase()}".`
              : 'Connect Supabase in .env to verify issued platform certificates.'
          }
          action={
            <Link to="/">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Home
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <Card padding="lg" className="space-y-5">
        <div className="flex items-center justify-between">
          <Badge variant={cert.is_revoked ? 'danger' : 'success'}>
            {cert.is_revoked ? (
              <span className="inline-flex items-center gap-1"><XCircle className="h-3.5 w-3.5" /> Revoked</span>
            ) : (
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Valid Platform Certificate</span>
            )}
          </Badge>
          <span className="font-mono text-xs text-muted">{cert.verification_code}</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-foreground">{cert.title}</h1>
          <p className="mt-1 text-sm text-foreground-secondary">{cert.category_label}</p>
        </div>

        {cert.recipient && (
          <div className="rounded-lg border border-border bg-surface-subtle p-4 text-sm">
            <p className="text-xs uppercase text-muted">Awarded To</p>
            <Link to={`/profile/${cert.recipient.username}`} className="mt-1 block font-semibold text-primary hover:underline">
              {cert.recipient.display_name} (@{cert.recipient.username})
            </Link>
            <p className="mt-1 text-xs text-muted">
              Issued on {new Date(cert.issued_at).toLocaleDateString()}
            </p>
          </div>
        )}

        <p className="text-xs italic text-muted">{cert.scope_note}</p>
      </Card>
    </div>
  );
}
