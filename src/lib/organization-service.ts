import { verifyAdminPermission } from './admin-access-service';
import { getAuthenticatedUserId } from './auth-session';
import { compressImageFile, validateImageFile } from './image-upload';
import { sanitizeExternalUrl, sanitizeTextInput } from './security';
import { isSupabaseConfigured, supabase } from './supabase';

export type OrganizationEntityType =
  | 'pvt_ltd'
  | 'llp'
  | 'proprietorship'
  | 'early_startup'
  | 'college_lab';

export type OrganizationTeamSize = '1-10' | '11-50' | '51-200' | '200+';

export type OrganizationVerificationStatus =
  | 'pending'
  | 'verified_company'
  | 'emerging_startup'
  | 'rejected';

export type CompensationType = 'paid' | 'unpaid' | 'stipend' | 'freelance_budget';

export const ENTITY_TYPE_LABELS: Record<OrganizationEntityType, string> = {
  pvt_ltd: 'Pvt. Ltd.',
  llp: 'LLP',
  proprietorship: 'Proprietorship',
  early_startup: 'Early-Stage Startup',
  college_lab: 'College Lab / Club',
};

export const ENTITY_TYPE_OPTIONS: Array<{ value: OrganizationEntityType; label: string }> = [
  { value: 'pvt_ltd', label: 'Private Limited (Pvt. Ltd.)' },
  { value: 'llp', label: 'Limited Liability Partnership (LLP)' },
  { value: 'proprietorship', label: 'Sole Proprietorship' },
  { value: 'early_startup', label: 'Early-Stage / Pre-Reg Startup' },
  { value: 'college_lab', label: 'College Lab / Research Team' },
];

export const TEAM_SIZE_OPTIONS: Array<{ value: OrganizationTeamSize; label: string }> = [
  { value: '1-10', label: '1–10 members' },
  { value: '11-50', label: '11–50 members' },
  { value: '51-200', label: '51–200 members' },
  { value: '200+', label: '200+ members' },
];

export const COMPENSATION_TYPE_OPTIONS: Array<{ value: CompensationType; label: string }> = [
  { value: 'stipend', label: 'Stipend' },
  { value: 'paid', label: 'Paid (Salary)' },
  { value: 'freelance_budget', label: 'Freelance Budget' },
  { value: 'unpaid', label: 'Unpaid / Learning' },
];

export const ORG_VERIFICATION_DOCS_BUCKET = 'org-verification-docs';
export const ORG_LOGOS_BUCKET = 'banner-images';
export const MAX_ORG_DOC_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_ORG_DOC_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const;

export interface OrganizationRecord {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  logoUrl?: string;
  entityType: OrganizationEntityType;
  websiteUrl?: string;
  linkedinUrl?: string;
  location: string;
  teamSize: OrganizationTeamSize;
  shortBio: string;
  contactName: string;
  contactRole: string;
  workEmail: string;
  contactLinkedinUrl?: string;
  contactPhone?: string;
  registrationId?: string;
  verificationDocPath?: string;
  verificationStatus: OrganizationVerificationStatus;
  isDomainMatched: boolean;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicOrgBadge {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  entityType: OrganizationEntityType;
  websiteUrl?: string;
  verificationStatus: 'verified_company' | 'emerging_startup';
}

const GENERIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'zoho.com',
  'yandex.com',
  'mail.com',
  'gmx.com',
  'rediffmail.com',
  'github.com',
  'linkedin.com',
]);

export function computeClientDomainMatch(workEmail: string, websiteUrl?: string): boolean {
  if (!workEmail || !websiteUrl) return false;
  const emailDomain = workEmail.split('@')[1]?.trim().toLowerCase().replace(/^www\./, '');
  if (!emailDomain || GENERIC_EMAIL_DOMAINS.has(emailDomain)) return false;
  try {
    const parsed = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`);
    const siteDomain = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!siteDomain || GENERIC_EMAIL_DOMAINS.has(siteDomain)) return false;
    return (
      emailDomain === siteDomain ||
      emailDomain.endsWith(`.${siteDomain}`) ||
      siteDomain.endsWith(`.${emailDomain}`)
    );
  } catch {
    return false;
  }
}

function slugifyOrg(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'org'}-${crypto.randomUUID().slice(0, 6)}`;
}

function mapOrgRow(row: Record<string, unknown>): OrganizationRecord {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name ?? ''),
    slug: String(row.slug ?? ''),
    logoUrl: row.logo_url ? String(row.logo_url) : undefined,
    entityType: (row.entity_type as OrganizationEntityType) ?? 'early_startup',
    websiteUrl: row.website_url ? String(row.website_url) : undefined,
    linkedinUrl: row.linkedin_url ? String(row.linkedin_url) : undefined,
    location: String(row.location ?? ''),
    teamSize: (row.team_size as OrganizationTeamSize) ?? '1-10',
    shortBio: String(row.short_bio ?? ''),
    contactName: String(row.contact_name ?? ''),
    contactRole: String(row.contact_role ?? ''),
    workEmail: String(row.work_email ?? ''),
    contactLinkedinUrl: row.contact_linkedin_url ? String(row.contact_linkedin_url) : undefined,
    contactPhone: row.contact_phone ? String(row.contact_phone) : undefined,
    registrationId: row.registration_id ? String(row.registration_id) : undefined,
    verificationDocPath: row.verification_doc_path ? String(row.verification_doc_path) : undefined,
    verificationStatus: (row.verification_status as OrganizationVerificationStatus) ?? 'pending',
    isDomainMatched: Boolean(row.is_domain_matched),
    adminNotes: row.admin_notes ? String(row.admin_notes) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchMyOrganization(): Promise<OrganizationRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const userId = await getAuthenticatedUserId();
  if (!userId) return null;

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return mapOrgRow(data as Record<string, unknown>);
}

export async function uploadOrgLogo(file: File): Promise<string> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to upload a logo.');

  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const { blob, dataUrl, contentType } = await compressImageFile(file, 512, 0.85);
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `org-logos/${userId}/${crypto.randomUUID()}.${ext}`;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from(ORG_LOGOS_BUCKET)
      .upload(filePath, blob, { contentType, cacheControl: '3600', upsert: false });

    if (!error) {
      const { data: pub } = supabase.storage.from(ORG_LOGOS_BUCKET).getPublicUrl(filePath);
      if (pub?.publicUrl) return pub.publicUrl;
    }
  }

  return dataUrl;
}

export async function uploadOrgVerificationDoc(file: File): Promise<string> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to upload verification documents.');

  if (
    !ALLOWED_ORG_DOC_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_ORG_DOC_MIME_TYPES)[number],
    )
  ) {
    throw new Error('Only PDF, JPG, and PNG documents are accepted.');
  }
  if (file.size > MAX_ORG_DOC_BYTES) {
    throw new Error('Verification document must be 5 MB or smaller.');
  }

  const ext =
    file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
  const storagePath = `${userId}/${crypto.randomUUID()}.${ext}`;

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase storage is not configured.');
  }

  const { error } = await supabase.storage
    .from(ORG_VERIFICATION_DOCS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Unable to upload verification document.');
  }

  return storagePath;
}

export async function createSignedVerificationDocUrl(path: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase storage is not configured.');
  }
  const { data, error } = await supabase.storage
    .from(ORG_VERIFICATION_DOCS_BUCKET)
    .createSignedUrl(path, 300); // 5-minute short-lived URL

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure document link.');
  }
  return data.signedUrl;
}

export async function createOrganizationRecord(input: {
  name: string;
  logoUrl?: string;
  entityType: OrganizationEntityType;
  websiteUrl?: string;
  linkedinUrl?: string;
  location: string;
  teamSize: OrganizationTeamSize;
  shortBio: string;
  contactName: string;
  contactRole: string;
  workEmail: string;
  contactLinkedinUrl?: string;
  contactPhone?: string;
  registrationId?: string;
  verificationDocPath?: string;
}): Promise<OrganizationRecord> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to register your organization.');
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const name = sanitizeTextInput(input.name, 120);
  if (name.length < 2) throw new Error('Organization name is required.');
  const location = sanitizeTextInput(input.location, 120);
  if (!location) throw new Error('City / location is required.');
  const shortBio = sanitizeTextInput(input.shortBio, 500);
  if (shortBio.length < 10) throw new Error('Please add a short bio (at least 10 characters).');
  const contactName = sanitizeTextInput(input.contactName, 120);
  const contactRole = sanitizeTextInput(input.contactRole, 120);
  const workEmail = input.workEmail.trim().toLowerCase();
  if (!contactName || !contactRole || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail)) {
    throw new Error('Please provide a valid contact name, role, and work email.');
  }

  const websiteUrl = input.websiteUrl?.trim() ? sanitizeExternalUrl(input.websiteUrl) : undefined;
  if (input.websiteUrl?.trim() && !websiteUrl) {
    throw new Error('Website / GitHub URL must be a valid https:// URL.');
  }
  const linkedinUrl = input.linkedinUrl?.trim() ? sanitizeExternalUrl(input.linkedinUrl) : undefined;
  if (input.linkedinUrl?.trim() && !linkedinUrl) {
    throw new Error('Company LinkedIn URL must be a valid https:// URL.');
  }
  const contactLinkedinUrl = input.contactLinkedinUrl?.trim()
    ? sanitizeExternalUrl(input.contactLinkedinUrl)
    : undefined;
  if (input.contactLinkedinUrl?.trim() && !contactLinkedinUrl) {
    throw new Error('Personal LinkedIn URL must be a valid https:// URL.');
  }

  const hasProof =
    Boolean(input.registrationId?.trim()) ||
    Boolean(input.verificationDocPath?.trim()) ||
    Boolean(websiteUrl && (linkedinUrl || contactLinkedinUrl));

  if (!hasProof) {
    throw new Error(
      'Please provide at least one proof option: Registration ID, Verification Document upload, OR active Website/GitHub + LinkedIn.',
    );
  }

  const safeLogoUrl =
    input.logoUrl?.trim() &&
    (input.logoUrl.startsWith('data:image/') || sanitizeExternalUrl(input.logoUrl))
      ? input.logoUrl.trim()
      : null;

  const { data, error } = await supabase
    .from('organizations')
    .insert({
      owner_id: userId,
      name,
      slug: slugifyOrg(name),
      logo_url: safeLogoUrl,
      entity_type: input.entityType,
      website_url: websiteUrl ?? null,
      linkedin_url: linkedinUrl ?? null,
      location,
      team_size: input.teamSize,
      short_bio: shortBio,
      contact_name: contactName,
      contact_role: contactRole,
      work_email: workEmail,
      contact_linkedin_url: contactLinkedinUrl ?? null,
      contact_phone: input.contactPhone ? sanitizeTextInput(input.contactPhone, 30) : null,
      registration_id: input.registrationId ? sanitizeTextInput(input.registrationId, 60) : null,
      verification_doc_path: input.verificationDocPath?.trim() || null,
      verification_status: 'pending',
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Unable to register organization.');
  }

  return mapOrgRow(data as Record<string, unknown>);
}

export async function submitOrganizationOpportunity(input: {
  organizationId: string;
  organizationName: string;
  title: string;
  opportunityType: 'job' | 'internship' | 'freelancing';
  locationMode: 'remote' | 'onsite' | 'hybrid';
  location: string;
  compensationType: CompensationType;
  compensationRange?: string;
  skills: string[];
  description: string;
  applyUrl?: string;
  applyEmail?: string;
  deadline?: string;
  antiScamConfirmed: boolean;
}): Promise<void> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to submit an opportunity.');
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  if (!input.antiScamConfirmed) {
    throw new Error('Please confirm the zero-fee anti-scam declaration to submit.');
  }

  const title = sanitizeTextInput(input.title, 140);
  if (title.length < 3) throw new Error('Role title must be at least 3 characters.');
  const description = sanitizeTextInput(input.description, 5000);
  if (description.length < 10) throw new Error('Please provide a role description (at least 10 characters).');

  let safeApplyUrl: string | undefined;
  if (input.applyUrl?.trim()) {
    const validated = sanitizeExternalUrl(input.applyUrl);
    if (!validated) throw new Error('Application link must be a valid https:// URL.');
    safeApplyUrl = validated;
  }

  const applyEmail = input.applyEmail?.trim() || undefined;
  if (applyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applyEmail)) {
    throw new Error('Please enter a valid application email address.');
  }

  const skills = input.skills
    .map((s) => sanitizeTextInput(s, 40))
    .filter(Boolean)
    .slice(0, 15);

  const compRange = input.compensationRange ? sanitizeTextInput(input.compensationRange, 80) : undefined;
  const compDisplay =
    input.compensationType === 'unpaid'
      ? compRange || 'Unpaid'
      : compRange || input.compensationType.replace('_', ' ');

  const { error } = await supabase.from('opportunities').insert({
    organization_id: input.organizationId,
    organization: sanitizeTextInput(input.organizationName, 120),
    title,
    opportunity_type: input.opportunityType,
    location_mode: input.locationMode,
    location: sanitizeTextInput(input.location, 120) || 'Remote',
    compensation: compDisplay,
    compensation_type: input.compensationType,
    compensation_range: compRange ?? null,
    skills,
    required_skills: skills,
    description,
    apply_url: safeApplyUrl ?? null,
    apply_email: applyEmail ?? null,
    deadline: input.deadline?.trim() || null,
    anti_scam_confirmed: true,
    approval_status: 'pending',
    is_active: false,
    is_published: false,
    created_by: userId,
    posted_by: userId,
  });

  if (error) {
    throw new Error(error.message || 'Unable to submit opportunity for review.');
  }
}

export async function fetchPublicOrganizationBadges(): Promise<Record<string, PublicOrgBadge>> {
  if (!isSupabaseConfigured || !supabase) return {};
  try {
    const { data, error } = await supabase.rpc('get_public_organization_badges');
    if (error || !Array.isArray(data)) return {};
    const map: Record<string, PublicOrgBadge> = {};
    for (const row of data as Array<Record<string, unknown>>) {
      const id = String(row.id);
      const status = String(row.verification_status);
      if (status !== 'verified_company' && status !== 'emerging_startup') continue;
      map[id] = {
        id,
        name: String(row.name ?? ''),
        slug: String(row.slug ?? ''),
        logoUrl: row.logo_url ? String(row.logo_url) : undefined,
        entityType: (row.entity_type as OrganizationEntityType) ?? 'early_startup',
        websiteUrl: row.website_url ? String(row.website_url) : undefined,
        verificationStatus: status,
      };
    }
    return map;
  } catch {
    return {};
  }
}

export async function fetchOrganizationsForReview(): Promise<OrganizationRecord[]> {
  await verifyAdminPermission('can_manage_opportunities');
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('get_organizations_for_review');
  if (!error && Array.isArray(data)) {
    return data.map((row) => mapOrgRow(row as Record<string, unknown>));
  }

  // Fallback direct query if RPC isn't deployed yet
  const { data: rows, error: directErr } = await supabase
    .from('organizations')
    .select('*')
    .order('created_at', { ascending: false });

  if (directErr || !rows) return [];
  return rows.map((row) => mapOrgRow(row as Record<string, unknown>));
}

export async function reviewOrganizationAction(input: {
  organizationId: string;
  decision: 'verified_company' | 'emerging_startup' | 'rejected';
  adminNotes?: string;
}): Promise<void> {
  const reviewerId = await verifyAdminPermission('can_manage_opportunities');
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const notes = input.adminNotes ? sanitizeTextInput(input.adminNotes, 500) : null;

  const { error: orgErr } = await supabase
    .from('organizations')
    .update({
      verification_status: input.decision,
      admin_notes: notes,
    })
    .eq('id', input.organizationId);

  if (orgErr) {
    throw new Error(orgErr.message || 'Unable to update organization status.');
  }

  if (input.decision === 'verified_company' || input.decision === 'emerging_startup') {
    await supabase
      .from('opportunities')
      .update({
        approval_status: 'approved',
        is_active: true,
        is_published: true,
      })
      .eq('organization_id', input.organizationId)
      .eq('approval_status', 'pending');
  } else {
    await supabase
      .from('opportunities')
      .update({
        approval_status: 'rejected',
        is_active: false,
        is_published: false,
      })
      .eq('organization_id', input.organizationId)
      .eq('approval_status', 'pending');
  }

  await supabase.from('admin_audit_logs').insert({
    admin_id: reviewerId,
    action: `organization:${input.decision}`,
    target_type: 'organization',
    target_id: input.organizationId,
    details: { notes },
  });
}

export async function reviewOpportunityApprovalAction(input: {
  opportunityId: string;
  decision: 'approved' | 'rejected';
}): Promise<void> {
  const reviewerId = await verifyAdminPermission('can_manage_opportunities');
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const isApproved = input.decision === 'approved';
  const { error } = await supabase
    .from('opportunities')
    .update({
      approval_status: input.decision,
      is_active: isApproved,
      is_published: isApproved,
    })
    .eq('id', input.opportunityId);

  if (error) {
    throw new Error(error.message || 'Unable to update opportunity approval status.');
  }

  await supabase.from('admin_audit_logs').insert({
    admin_id: reviewerId,
    action: `opportunity:${input.decision}`,
    target_type: 'opportunity',
    target_id: input.opportunityId,
    details: {},
  });
}
