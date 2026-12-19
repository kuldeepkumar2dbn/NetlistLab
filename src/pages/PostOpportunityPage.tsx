import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  FileUp,
  ImagePlus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select, Skeleton, Textarea } from '../components/ui';
import {
  COMPENSATION_TYPE_OPTIONS,
  computeClientDomainMatch,
  createOrganizationRecord,
  ENTITY_TYPE_LABELS,
  ENTITY_TYPE_OPTIONS,
  fetchMyOrganization,
  submitOrganizationOpportunity,
  TEAM_SIZE_OPTIONS,
  uploadOrgLogo,
  uploadOrgVerificationDoc,
  type CompensationType,
  type OrganizationEntityType,
  type OrganizationRecord,
  type OrganizationTeamSize,
} from '../lib/organization-service';

const ROLE_TYPE_OPTIONS = [
  { value: 'internship', label: 'Internship' },
  { value: 'job', label: 'Full-Time Job' },
  { value: 'freelancing', label: 'Freelance / Contract' },
];

const MODE_OPTIONS = [
  { value: 'remote', label: 'Remote' },
  { value: 'onsite', label: 'On-Site' },
  { value: 'hybrid', label: 'Hybrid' },
];

const STEPS = [
  { id: 1, title: 'Organization Identity', icon: Building2 },
  { id: 2, title: 'Contact & Verification', icon: ShieldCheck },
  { id: 3, title: 'Draft Opportunity', icon: Briefcase },
] as const;

export function PostOpportunityPage() {
  const [loadingOrg, setLoadingOrg] = useState(true);
  const [existingOrg, setExistingOrg] = useState<OrganizationRecord | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1 — Organization Identity
  const [orgName, setOrgName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [entityType, setEntityType] = useState<OrganizationEntityType>('early_startup');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [orgLocation, setOrgLocation] = useState('');
  const [teamSize, setTeamSize] = useState<OrganizationTeamSize>('1-10');
  const [shortBio, setShortBio] = useState('');

  // Step 2 — Contact & Verification
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [contactLinkedinUrl, setContactLinkedinUrl] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [registrationId, setRegistrationId] = useState('');
  const [verificationDocPath, setVerificationDocPath] = useState('');
  const [verificationDocName, setVerificationDocName] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Step 3 — Draft First Opportunity
  const [title, setTitle] = useState('');
  const [opportunityType, setOpportunityType] = useState<'job' | 'internship' | 'freelancing'>('internship');
  const [locationMode, setLocationMode] = useState<'remote' | 'onsite' | 'hybrid'>('remote');
  const [roleLocation, setRoleLocation] = useState('Remote');
  const [compensationType, setCompensationType] = useState<CompensationType>('stipend');
  const [compensationRange, setCompensationRange] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [description, setDescription] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [applyEmail, setApplyEmail] = useState('');
  const [deadline, setDeadline] = useState('');
  const [antiScamConfirmed, setAntiScamConfirmed] = useState(false);

  useEffect(() => {
    fetchMyOrganization()
      .then((org) => {
        if (org) {
          setExistingOrg(org);
          setOrgName(org.name);
          setStep(3);
        }
      })
      .finally(() => setLoadingOrg(false));
  }, []);

  const domainMatchedPreview = useMemo(
    () => computeClientDomainMatch(workEmail, websiteUrl),
    [workEmail, websiteUrl],
  );

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrorMsg(null);
    try {
      const url = await uploadOrgLogo(file);
      setLogoUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    setErrorMsg(null);
    try {
      const storagePath = await uploadOrgVerificationDoc(file);
      setVerificationDocPath(storagePath);
      setVerificationDocName(file.name);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  }

  function validateStep1(): boolean {
    setErrorMsg(null);
    if (orgName.trim().length < 2) {
      setErrorMsg('Please enter your organization or startup name.');
      return false;
    }
    if (!orgLocation.trim()) {
      setErrorMsg('Please enter your city / location.');
      return false;
    }
    if (shortBio.trim().length < 10) {
      setErrorMsg('Please write a brief 2–3 line bio (at least 10 characters).');
      return false;
    }
    return true;
  }

  function validateStep2(): boolean {
    setErrorMsg(null);
    if (!contactName.trim() || !contactRole.trim()) {
      setErrorMsg('Please enter your full name and role/designation.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail.trim())) {
      setErrorMsg('Please enter a valid work email address.');
      return false;
    }
    const hasProof =
      Boolean(registrationId.trim()) ||
      Boolean(verificationDocPath.trim()) ||
      Boolean(websiteUrl.trim() && (linkedinUrl.trim() || contactLinkedinUrl.trim()));
    if (!hasProof) {
      setErrorMsg(
        'Provide at least one verification proof: Registration ID, private Document Upload (PDF/JPG/PNG), OR active Website/GitHub + LinkedIn.',
      );
      return false;
    }
    return true;
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!antiScamConfirmed) {
      setErrorMsg(
        'Please confirm that this role does not charge any registration, training, or deposit fee from applicants.',
      );
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 10) {
      setErrorMsg('Please enter a clear role title and description.');
      return;
    }

    setBusy(true);
    try {
      let targetOrg = existingOrg;
      if (!targetOrg) {
        targetOrg = await createOrganizationRecord({
          name: orgName,
          logoUrl: logoUrl || undefined,
          entityType,
          websiteUrl: websiteUrl || undefined,
          linkedinUrl: linkedinUrl || undefined,
          location: orgLocation,
          teamSize,
          shortBio,
          contactName,
          contactRole,
          workEmail,
          contactLinkedinUrl: contactLinkedinUrl || undefined,
          contactPhone: contactPhone || undefined,
          registrationId: registrationId || undefined,
          verificationDocPath: verificationDocPath || undefined,
        });
        setExistingOrg(targetOrg);
      }

      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await submitOrganizationOpportunity({
        organizationId: targetOrg.id,
        organizationName: targetOrg.name,
        title,
        opportunityType,
        locationMode,
        location: roleLocation || 'Remote',
        compensationType,
        compensationRange: compensationRange || undefined,
        skills,
        description,
        applyUrl: applyUrl || undefined,
        applyEmail: applyEmail || undefined,
        deadline: deadline || undefined,
        antiScamConfirmed,
      });

      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit for review.');
    } finally {
      setBusy(false);
    }
  }

  if (loadingOrg) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <Card padding="lg" className="space-y-5 border-[#0069FD]/30 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0069FD]/10 text-[#0069FD] dark:bg-[#0069FD]/20 dark:text-[#60A5FA]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <Badge variant="primary">Submitted for Review</Badge>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Thank you for posting on NetlistLab!
            </h1>
            <p className="mx-auto max-w-lg text-sm leading-relaxed text-foreground-secondary">
              Submitted for Review &mdash; Our team will verify your organization and publish your
              listing shortly.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/opportunities">
              <Button variant="primary">Back to Opportunities</Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setSubmitted(false);
                setTitle('');
                setDescription('');
                setCompensationRange('');
                setSkillsText('');
                setApplyUrl('');
                setApplyEmail('');
                setDeadline('');
                setAntiScamConfirmed(false);
                setStep(3);
              }}
            >
              Post Another Role
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground-secondary transition-colors hover:text-[#0069FD] dark:hover:text-[#60A5FA]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Opportunities</span>
        </Link>
      </div>

      <div className="space-y-2 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">For Companies &amp; Startups</Badge>
          {existingOrg && (
            <Badge
              variant={
                existingOrg.verificationStatus === 'verified_company'
                  ? 'primary'
                  : existingOrg.verificationStatus === 'emerging_startup'
                    ? 'success'
                    : 'warning'
              }
              className="inline-flex items-center gap-1"
            >
              {existingOrg.verificationStatus === 'verified_company' && (
                <BadgeCheck className="h-3.5 w-3.5" />
              )}
              {existingOrg.verificationStatus === 'emerging_startup' && (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {existingOrg.name} ({ENTITY_TYPE_LABELS[existingOrg.entityType]})
              </span>
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {existingOrg ? 'Post a New Opportunity' : 'Hire Hardware & Software Builders'}
        </h1>
        <p className="text-sm text-foreground-secondary">
          {existingOrg
            ? `Posting under ${existingOrg.name}. New listings are reviewed quickly before appearing publicly.`
            : 'Complete quick organization onboarding and draft your first role. Our team verifies every employer to keep listings scam-free.'}
        </p>
      </div>

      {/* Stepper Indicator (hidden when returning org jumps directly to Step 3) */}
      {!existingOrg && (
        <div className="mt-6 grid grid-cols-3 gap-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <div
                key={s.id}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-[#0069FD] bg-[#0069FD]/10 text-[#0069FD] dark:text-[#60A5FA]'
                    : isDone
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-border bg-card text-muted'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {s.id}. {s.title}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {errorMsg && (
        <div className="mt-5 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-sm text-[#DC2626] dark:border-[#F43F5E]/35 dark:bg-[#F43F5E]/15 dark:text-[#F43F5E]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleFinalSubmit} className="mt-6 space-y-6">
        {/* STEP 1 — ORGANIZATION IDENTITY */}
        {step === 1 && !existingOrg && (
          <Card padding="lg" className="space-y-5">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                Step 1 &mdash; Organization Identity
              </h2>
              <p className="text-xs text-muted">
                Tell builders who you are and what your team builds.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Brand / Organization Name"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Vector Robotics Labs"
              />
              <Select
                label="Entity Type"
                value={entityType}
                onChange={(e) => setEntityType(e.target.value as OrganizationEntityType)}
                options={ENTITY_TYPE_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="City / Location"
                required
                value={orgLocation}
                onChange={(e) => setOrgLocation(e.target.value)}
                placeholder="e.g. Bengaluru, India"
              />
              <Select
                label="Team Size"
                value={teamSize}
                onChange={(e) => setTeamSize(e.target.value as OrganizationTeamSize)}
                options={TEAM_SIZE_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Website or GitHub URL (https://...)"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://company.com or https://github.com/org"
              />
              <Input
                label="Company LinkedIn URL (https://...)"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/company/..."
              />
            </div>

            <Textarea
              label="Short Bio (2–3 lines)"
              required
              rows={3}
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              placeholder="Briefly describe your products, hardware/software focus, and team mission..."
            />

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-foreground">
                Organization Logo (Optional &middot; PNG, JPG, WebP)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground hover:border-[#0069FD]/50">
                  <ImagePlus className="h-4 w-4 text-[#0069FD]" />
                  <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={uploadingLogo}
                    onChange={handleLogoUpload}
                  />
                </label>
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt="Organization logo preview"
                    className="h-12 w-12 rounded-xl border border-border object-cover"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-border pt-4">
              <Button
                type="button"
                variant="primary"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
              >
                Next: Contact &amp; Verification
              </Button>
            </div>
          </Card>
        )}

        {/* STEP 2 — CONTACT & VERIFICATION */}
        {step === 2 && !existingOrg && (
          <Card padding="lg" className="space-y-5">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                Step 2 &mdash; Contact &amp; Verification
              </h2>
              <p className="text-xs text-muted">
                Private verification details are never shown publicly. Phone &amp; uploaded documents
                are visible only to full NetlistLab admins.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Rohan Kulkarni"
              />
              <Input
                label="Role / Designation"
                required
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                placeholder="e.g. Founder / Engineering Lead"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Input
                  label="Work Email"
                  type="email"
                  required
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  placeholder="you@company.com"
                />
                {workEmail.includes('@') && websiteUrl.trim() && (
                  <p className="text-[11px] font-medium">
                    {domainMatchedPreview ? (
                      <span className="text-[#0069FD] dark:text-[#60A5FA]">
                        Domain matches website (verified server-side on submit)
                      </span>
                    ) : (
                      <span className="text-amber-600 dark:text-amber-400">
                        Generic or non-matching email domain &mdash; manual review required
                      </span>
                    )}
                  </p>
                )}
              </div>
              <Input
                label="Personal LinkedIn URL (https://...)"
                value={contactLinkedinUrl}
                onChange={(e) => setContactLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Phone / WhatsApp (Optional &middot; Private)"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98XXXXXX10"
              />
              <Input
                label="Registration ID (Optional: GSTIN / CIN / LLPIN / Udyam / DPIIT)"
                value={registrationId}
                onChange={(e) => setRegistrationId(e.target.value)}
                placeholder="e.g. 29ABCDE1234F1Z5"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/60 p-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Verification Proof (Provide at least one)
                </p>
                <p className="text-[11px] text-muted">
                  Enter a Registration ID above, upload a private proof document below (PDF/JPG/PNG,
                  max 5 MB), OR provide both an active Website/GitHub URL and a LinkedIn URL.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:border-[#0069FD]/50">
                  <FileUp className="h-4 w-4 text-[#0069FD]" />
                  <span>{uploadingDoc ? 'Uploading...' : 'Upload Verification Document'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    className="hidden"
                    disabled={uploadingDoc}
                    onChange={handleDocUpload}
                  />
                </label>
                {verificationDocName && (
                  <Badge variant="success">{verificationDocName} uploaded</Badge>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                onClick={() => setStep(1)}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="primary"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => {
                  if (validateStep2()) setStep(3);
                }}
              >
                Next: Draft Opportunity
              </Button>
            </div>
          </Card>
        )}

        {/* STEP 3 — DRAFT OPPORTUNITY */}
        {step === 3 && (
          <Card padding="lg" className="space-y-5">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                {existingOrg ? 'Draft Opportunity' : 'Step 3 — Draft First Opportunity'}
              </h2>
              <p className="text-xs text-muted">
                Listings enter our review queue as pending and go live as soon as approved.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Role Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Embedded Firmware Intern (ESP32/STM32)"
              />
              <Select
                label="Role Type"
                value={opportunityType}
                onChange={(e) =>
                  setOpportunityType(e.target.value as 'job' | 'internship' | 'freelancing')
                }
                options={ROLE_TYPE_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Work Mode"
                value={locationMode}
                onChange={(e) =>
                  setLocationMode(e.target.value as 'remote' | 'onsite' | 'hybrid')
                }
                options={MODE_OPTIONS}
              />
              <Input
                label="Location"
                required
                value={roleLocation}
                onChange={(e) => setRoleLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Remote"
              />
              <Select
                label="Compensation Type"
                value={compensationType}
                onChange={(e) => setCompensationType(e.target.value as CompensationType)}
                options={COMPENSATION_TYPE_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Stipend / Salary / Budget Range"
                value={compensationRange}
                onChange={(e) => setCompensationRange(e.target.value)}
                placeholder="e.g. ₹15,000–₹25,000/mo or ₹40k fixed"
              />
              <Input
                label="Required Skills (comma-separated)"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="C++, ESP32, KiCad, FreeRTOS, React"
              />
            </div>

            <Textarea
              label="Short Description & Deliverables"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize responsibilities, expected outcomes, duration, and what makes this role exciting..."
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Application Link (https://...)"
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://company.com/apply"
              />
              <Input
                label="Or Application Email"
                type="email"
                value={applyEmail}
                onChange={(e) => setApplyEmail(e.target.value)}
                placeholder="careers@company.com"
              />
              <Input
                label="Deadline (Optional)"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#DC2626]/25 bg-[#DC2626]/5 p-4 text-xs text-foreground-secondary dark:border-[#F43F5E]/30 dark:bg-[#F43F5E]/10">
              <input
                type="checkbox"
                checked={antiScamConfirmed}
                onChange={(e) => setAntiScamConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border accent-[#DC2626]"
                required
              />
              <span>
                <strong className="text-foreground">Anti-Scam Declaration:</strong> I confirm this
                role does not charge any registration, training, or deposit fee from applicants.
              </span>
            </label>

            <div className="flex items-center justify-between border-t border-border pt-4">
              {!existingOrg ? (
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setStep(2)}
                >
                  Back
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="submit"
                variant="danger"
                isLoading={busy}
                leftIcon={<ShieldCheck className="h-4 w-4" />}
              >
                Submit for Review
              </Button>
            </div>
          </Card>
        )}
      </form>
    </div>
  );
}
