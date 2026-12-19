import { NEWS_ARTICLES, NEWS_UPDATED_EVENT } from '../config/news-data';

function notifyNewsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NEWS_UPDATED_EVENT));
  }
}
import { verifyAdminPermission } from './admin-access-service';
import { getAuthenticatedUserId } from './auth-session';
import { ALLOWED_IMAGE_MIME_TYPES, compressImageFile } from './image-upload';
import { sanitizeExternalUrl, sanitizeTextInput } from './security';
import { isSupabaseConfigured, supabase } from './supabase';

// ============================================================================
// 1. NEWS
// ============================================================================

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  category: string;
  sourceName: string;
  sourceUrl?: string;
  imageUrl?: string;
  isPublished: boolean;
  isDemo: boolean;
  createdAt: string;
}

const STORAGE_NEWS_KEY = 'netlistlab_admin_news_v1';

function readLocalNews(): NewsItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_NEWS_KEY);
    if (raw) return JSON.parse(raw) as NewsItem[];
  } catch {
    // Ignore storage errors
  }
  return [];
}

function writeLocalNews(items: NewsItem[]) {
  try {
    localStorage.setItem(STORAGE_NEWS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

function slugifyNews(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'news'}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function fetchPublishedNews(options?: {
  category?: string;
}): Promise<NewsItem[]> {
  const categoryFilter = options?.category?.trim();
  const useCategoryFilter = Boolean(categoryFilter && categoryFilter.toLowerCase() !== 'all');

  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('news')
        .select('id, title, slug, summary, content, category, source_name, source_url, image_url, is_published, is_demo, created_at')
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (useCategoryFilter && categoryFilter) {
        query = query.ilike('category', categoryFilter);
      }

      const { data, error } = await query;

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          title: String(row.title),
          slug: String(row.slug),
          summary: String(row.summary ?? ''),
          content: String(row.content ?? ''),
          category: String(row.category ?? 'Engineering').trim(),
          sourceName: String(row.source_name ?? 'NetlistLab'),
          sourceUrl: row.source_url ? String(row.source_url) : undefined,
          imageUrl: row.image_url ? String(row.image_url) : undefined,
          isPublished: Boolean(row.is_published),
          isDemo: Boolean(row.is_demo),
          createdAt: String(row.created_at),
        }));
      }
      if (!error && data && useCategoryFilter) {
        // Return empty when a specific category genuinely has no DB articles yet
        return [];
      }
    } catch {
      // Fallback
    }
  }

  const local = readLocalNews()
    .filter((n) => n.isPublished)
    .filter(
      (n) =>
        !useCategoryFilter ||
        n.category.trim().toLowerCase() === categoryFilter!.toLowerCase(),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (local.length > 0) return local;

  return NEWS_ARTICLES.filter(
    (a) =>
      !useCategoryFilter ||
      a.category.trim().toLowerCase() === categoryFilter!.toLowerCase(),
  ).map((a) => ({
    id: a.id,
    title: a.title,
    slug: a.slug,
    summary: a.summary,
    content: a.brief,
    category: a.category,
    sourceName: a.sourceName,
    sourceUrl: a.sourceUrl,
    imageUrl: a.coverImage,
    isPublished: true,
    isDemo: true,
    createdAt: a.publishedAt,
  }));
}

export async function fetchAllNewsAdmin(): Promise<NewsItem[]> {
  await verifyAdminPermission('can_manage_news');

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('news')
        .select('id, title, slug, summary, content, category, source_name, source_url, image_url, is_published, is_demo, created_at')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((row) => ({
          id: String(row.id),
          title: String(row.title),
          slug: String(row.slug),
          summary: String(row.summary ?? ''),
          content: String(row.content ?? ''),
          category: String(row.category ?? 'Engineering'),
          sourceName: String(row.source_name ?? 'NetlistLab'),
          sourceUrl: row.source_url ? String(row.source_url) : undefined,
          imageUrl: row.image_url ? String(row.image_url) : undefined,
          isPublished: Boolean(row.is_published),
          isDemo: Boolean(row.is_demo),
          createdAt: String(row.created_at),
        }));
      }
    } catch {
      // Fallback
    }
  }

  return readLocalNews();
}

export async function createNewsAction(input: {
  title: string;
  category: string;
  summary: string;
  content: string;
  imageUrl?: string;
  sourceName: string;
  sourceUrl?: string;
  isPublished?: boolean;
  isDemo?: boolean;
}): Promise<NewsItem[]> {
  const adminId = await verifyAdminPermission('can_manage_news');

  const title = sanitizeTextInput(input.title, 200);
  if (title.length < 3) throw new Error('News title must be at least 3 characters.');
  const summary = sanitizeTextInput(input.summary, 400);
  const content = sanitizeTextInput(input.content, 12000);
  const category = sanitizeTextInput(input.category, 60) || 'Engineering';
  const sourceName = sanitizeTextInput(input.sourceName, 80) || 'NetlistLab';

  let safeSourceUrl: string | undefined;
  if (input.sourceUrl?.trim()) {
    const validated = sanitizeExternalUrl(input.sourceUrl);
    if (!validated) throw new Error('Source URL must be a valid https:// URL.');
    safeSourceUrl = validated;
  }

  let safeImageUrl: string | undefined;
  if (input.imageUrl?.trim()) {
    const validatedImg =
      input.imageUrl.startsWith('data:image/')
        ? input.imageUrl.trim()
        : sanitizeExternalUrl(input.imageUrl);
    if (!validatedImg) throw new Error('Cover image URL must be a valid https:// URL.');
    safeImageUrl = validatedImg;
  }

  const id = crypto.randomUUID();
  const slug = slugifyNews(title);
  const isPublished = input.isPublished ?? true;
  const isDemo = input.isDemo ?? false;
  const createdAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('news').insert({
      id,
      title,
      slug,
      summary,
      content,
      category,
      source_name: sourceName,
      source_url: safeSourceUrl ?? null,
      image_url: safeImageUrl ?? null,
      published_by: adminId,
      is_published: isPublished,
      is_demo: isDemo,
      created_at: createdAt,
    });
    if (error) throw new Error(error.message || 'Unable to publish news.');

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'news:create',
      target_type: 'news',
      target_id: id,
      details: { title, sourceName },
    });
  }

  const next: NewsItem[] = [
    {
      id,
      title,
      slug,
      summary,
      content,
      category,
      sourceName,
      sourceUrl: safeSourceUrl,
      imageUrl: safeImageUrl,
      isPublished,
      isDemo,
      createdAt,
    },
    ...readLocalNews(),
  ];
  writeLocalNews(next);
  notifyNewsUpdated();
  return fetchAllNewsAdmin();
}

export async function toggleNewsPublishedAction(id: string, isPublished: boolean): Promise<NewsItem[]> {
  const adminId = await verifyAdminPermission('can_manage_news');

  if (isSupabaseConfigured && supabase) {
    await supabase.from('news').update({ is_published: isPublished }).eq('id', id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: isPublished ? 'news:publish' : 'news:unpublish',
      target_type: 'news',
      target_id: id,
      details: { isPublished },
    });
  }

  const next = readLocalNews().map((n) => (n.id === id ? { ...n, isPublished } : n));
  writeLocalNews(next);
  notifyNewsUpdated();
  return fetchAllNewsAdmin();
}

export async function deleteNewsAction(id: string): Promise<NewsItem[]> {
  const adminId = await verifyAdminPermission('can_manage_news');

  if (isSupabaseConfigured && supabase) {
    await supabase.from('news').delete().eq('id', id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'news:delete',
      target_type: 'news',
      target_id: id,
      details: {},
    });
  }

  const next = readLocalNews().filter((n) => n.id !== id);
  writeLocalNews(next);
  notifyNewsUpdated();
  return fetchAllNewsAdmin();
}

// ============================================================================
// 2. OPPORTUNITIES (Jobs, Internships, Freelancing)
// ============================================================================

export type OpportunityType = 'job' | 'internship' | 'freelancing';
export type LocationMode = 'remote' | 'onsite' | 'hybrid';

export interface OpportunityItem {
  id: string;
  title: string;
  opportunityType: OpportunityType | string;
  organization: string;
  organizationId?: string | null;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  compensationType?: string;
  compensationRange?: string;
  applyEmail?: string;
  locationMode: LocationMode;
  location: string;
  compensation?: string;
  skills: string[];
  description: string;
  applyUrl?: string;
  deadline?: string;
  isActive: boolean;
  createdAt: string;
}

const STORAGE_OPPS_KEY = 'netlistlab_admin_opportunities_v1';

function readLocalOpps(): OpportunityItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_OPPS_KEY);
    if (raw) return JSON.parse(raw) as OpportunityItem[];
  } catch {
    // Ignore
  }
  return [];
}

function writeLocalOpps(items: OpportunityItem[]) {
  try {
    localStorage.setItem(STORAGE_OPPS_KEY, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

function mapOpportunityRow(row: Record<string, unknown>): OpportunityItem {
  const skillsArr = Array.isArray(row.skills)
    ? (row.skills as string[])
    : Array.isArray(row.required_skills)
      ? (row.required_skills as string[])
      : [];

  return {
    id: String(row.id),
    title: String(row.title),
    opportunityType: String(row.opportunity_type ?? 'internship'),
    organization: String(row.organization ?? 'NetlistLab Partner'),
    organizationId: row.organization_id ? String(row.organization_id) : null,
    approvalStatus: (row.approval_status as 'pending' | 'approved' | 'rejected') ?? 'approved',
    compensationType: row.compensation_type ? String(row.compensation_type) : undefined,
    compensationRange: row.compensation_range ? String(row.compensation_range) : undefined,
    applyEmail: row.apply_email ? String(row.apply_email) : undefined,
    locationMode: (row.location_mode as LocationMode) ?? 'remote',
    location: String(row.location ?? 'Remote'),
    compensation: row.compensation ? String(row.compensation) : undefined,
    skills: skillsArr,
    description: String(row.description ?? ''),
    applyUrl: row.apply_url ? String(row.apply_url) : undefined,
    deadline: row.deadline ? String(row.deadline) : undefined,
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : Boolean(row.is_published ?? true),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function fetchActiveOpportunities(): Promise<OpportunityItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('id, title, opportunity_type, organization, organization_id, approval_status, compensation_type, compensation_range, apply_email, location_mode, location, compensation, skills, required_skills, description, apply_url, deadline, is_active, is_published, created_at')
        .or('is_active.eq.true,is_published.eq.true')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data
          .map((r) => mapOpportunityRow(r as Record<string, unknown>))
          .filter((item) => item.approvalStatus !== 'pending' && item.approvalStatus !== 'rejected');
      }
    } catch {
      // Fallback
    }
  }

  return readLocalOpps().filter((o) => o.isActive);
}

export async function fetchAllOpportunitiesAdmin(): Promise<OpportunityItem[]> {
  await verifyAdminPermission('can_manage_opportunities');

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('id, title, opportunity_type, organization, organization_id, approval_status, compensation_type, compensation_range, apply_email, location_mode, location, compensation, skills, required_skills, description, apply_url, deadline, is_active, is_published, created_at')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((r) => mapOpportunityRow(r as Record<string, unknown>));
      }
    } catch {
      // Fallback
    }
  }

  return readLocalOpps();
}

export async function saveOpportunityAction(input: {
  id?: string;
  title: string;
  opportunityType: OpportunityType;
  organization: string;
  locationMode: LocationMode;
  location: string;
  compensation?: string;
  skills: string[];
  description: string;
  applyUrl?: string;
  deadline?: string;
  isActive?: boolean;
}): Promise<OpportunityItem[]> {
  const adminId = await verifyAdminPermission('can_manage_opportunities');

  const title = sanitizeTextInput(input.title, 140);
  if (title.length < 3) throw new Error('Opportunity title must be at least 3 characters.');
  const organization = sanitizeTextInput(input.organization, 120) || 'NetlistLab Partner';
  const location = sanitizeTextInput(input.location, 120) || 'Remote';
  const compensation = input.compensation ? sanitizeTextInput(input.compensation, 100) : undefined;
  const description = sanitizeTextInput(input.description, 5000);
  if (description.length < 10) throw new Error('Description must be at least 10 characters.');

  let safeApplyUrl: string | undefined;
  if (input.applyUrl?.trim()) {
    const validated = sanitizeExternalUrl(input.applyUrl);
    if (!validated) throw new Error('Apply URL must be a valid https:// URL.');
    safeApplyUrl = validated;
  }

  const skills = input.skills
    .map((s) => sanitizeTextInput(s, 40))
    .filter(Boolean)
    .slice(0, 15);

  const id = input.id ?? crypto.randomUUID();
  const isActive = input.isActive ?? true;
  const createdAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const payload = {
      id,
      title,
      opportunity_type: input.opportunityType,
      organization,
      location_mode: input.locationMode,
      location,
      compensation: compensation ?? null,
      skills,
      required_skills: skills,
      description,
      apply_url: safeApplyUrl ?? null,
      deadline: input.deadline?.trim() || null,
      is_active: isActive,
      is_published: isActive,
      created_by: adminId,
      posted_by: adminId,
    };

    const { error } = await supabase.from('opportunities').upsert(payload, { onConflict: 'id' });
    if (error) throw new Error(error.message || 'Unable to save opportunity.');

    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: input.id ? 'opportunity:update' : 'opportunity:create',
      target_type: 'opportunity',
      target_id: id,
      details: { title, type: input.opportunityType, organization },
    });
  }

  const nextItem: OpportunityItem = {
    id,
    title,
    opportunityType: input.opportunityType,
    organization,
    locationMode: input.locationMode,
    location,
    compensation,
    skills,
    description,
    applyUrl: safeApplyUrl,
    deadline: input.deadline?.trim() || undefined,
    isActive,
    createdAt,
  };
  const current = readLocalOpps();
  const exists = current.some((o) => o.id === id);
  const next = exists ? current.map((o) => (o.id === id ? nextItem : o)) : [nextItem, ...current];
  writeLocalOpps(next);
  return fetchAllOpportunitiesAdmin();
}

export async function toggleOpportunityActiveAction(id: string, isActive: boolean): Promise<OpportunityItem[]> {
  const adminId = await verifyAdminPermission('can_manage_opportunities');

  if (isSupabaseConfigured && supabase) {
    await supabase
      .from('opportunities')
      .update({ is_active: isActive, is_published: isActive })
      .eq('id', id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: isActive ? 'opportunity:activate' : 'opportunity:close',
      target_type: 'opportunity',
      target_id: id,
      details: { isActive },
    });
  }

  const next = readLocalOpps().map((o) => (o.id === id ? { ...o, isActive } : o));
  writeLocalOpps(next);
  return fetchAllOpportunitiesAdmin();
}

export async function deleteOpportunityAction(id: string): Promise<OpportunityItem[]> {
  const adminId = await verifyAdminPermission('can_manage_opportunities');

  if (isSupabaseConfigured && supabase) {
    await supabase.from('opportunities').delete().eq('id', id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      action: 'opportunity:delete',
      target_type: 'opportunity',
      target_id: id,
      details: {},
    });
  }

  const next = readLocalOpps().filter((o) => o.id !== id);
  writeLocalOpps(next);
  return fetchAllOpportunitiesAdmin();
}

// ============================================================================
// 3. MENTOR APPLICATIONS (Admin + Sub-Admin review)
// ============================================================================

export type MentorStatus = 'pending' | 'approved' | 'rejected';

export interface MentorApplicationItem {
  id: string;
  userId: string;
  fullName: string;
  headline: string;
  domain: string;
  qualifications: string;
  experienceYears: number;
  experienceDetails: string;
  featuredProjects: string[];
  portfolioUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  bio: string;
  status: MentorStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

const STORAGE_MENTORS_KEY = 'netlistlab_mentor_applications_v1';

function readLocalMentors(): MentorApplicationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_MENTORS_KEY);
    if (raw) return JSON.parse(raw) as MentorApplicationItem[];
  } catch {
    // Ignore
  }
  return [];
}

function writeLocalMentors(items: MentorApplicationItem[]) {
  try {
    localStorage.setItem(STORAGE_MENTORS_KEY, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export async function verifyAdminOrSubadminSession(): Promise<string> {
  return verifyAdminPermission('can_approve_mentors');
}

function mapMentorRow(row: Record<string, unknown>): MentorApplicationItem {
  const projectsRaw = row.featured_projects;
  let featuredProjects: string[] = [];
  if (Array.isArray(projectsRaw)) {
    featuredProjects = projectsRaw.map((p) => String(p));
  } else if (typeof projectsRaw === 'string' && projectsRaw.trim()) {
    featuredProjects = projectsRaw.split('\n').map((s) => s.trim()).filter(Boolean);
  }

  return {
    id: String(row.id),
    userId: String(row.user_id),
    fullName: String(row.full_name ?? ''),
    headline: String(row.headline ?? ''),
    domain: String(row.domain ?? ''),
    qualifications: String(row.qualifications ?? ''),
    experienceYears: Number(row.experience_years ?? 0),
    experienceDetails: String(row.experience_details ?? ''),
    featuredProjects,
    portfolioUrl: row.portfolio_url ? String(row.portfolio_url) : undefined,
    linkedinUrl: row.linkedin_url ? String(row.linkedin_url) : undefined,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    bio: String(row.bio ?? ''),
    status: (row.status as MentorStatus) ?? 'pending',
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function fetchApprovedMentors(): Promise<MentorApplicationItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('mentor_applications')
        .select('id, user_id, full_name, headline, domain, qualifications, experience_years, experience_details, featured_projects, portfolio_url, linkedin_url, avatar_url, bio, status, created_at')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((r) => mapMentorRow(r as Record<string, unknown>));
      }
    } catch {
      // Fallback
    }
  }

  return readLocalMentors().filter((m) => m.status === 'approved');
}

export async function fetchAllMentorApplications(): Promise<MentorApplicationItem[]> {
  await verifyAdminOrSubadminSession();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('mentor_applications')
        .select('id, user_id, full_name, headline, domain, qualifications, experience_years, experience_details, featured_projects, portfolio_url, linkedin_url, avatar_url, bio, status, reviewed_by, reviewed_at, created_at')
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map((r) => mapMentorRow(r as Record<string, unknown>));
      }
    } catch {
      // Fallback
    }
  }

  return readLocalMentors();
}

export const MENTOR_AVATARS_BUCKET = 'mentor-avatars';
export const MAX_MENTOR_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB

export async function uploadMentorAvatar(file: File): Promise<string> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to upload a profile photo.');

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new Error('Only JPG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_MENTOR_AVATAR_BYTES) {
    throw new Error('Profile photo must be 3 MB or smaller.');
  }

  const { blob, dataUrl, contentType } = await compressImageFile(file, 600, 0.85);
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/${crypto.randomUUID()}.${ext}`;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from(MENTOR_AVATARS_BUCKET)
      .upload(filePath, blob, {
        contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || 'Failed to upload profile photo.');
    }

    const { data: pub } = supabase.storage.from(MENTOR_AVATARS_BUCKET).getPublicUrl(filePath);
    if (pub?.publicUrl) {
      return pub.publicUrl;
    }
  }

  return dataUrl;
}

export async function submitMentorApplication(input: {
  fullName: string;
  headline: string;
  domain: string;
  qualifications: string;
  experienceYears: number;
  experienceDetails: string;
  featuredProjects: string[];
  portfolioUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  bio: string;
}): Promise<MentorApplicationItem> {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please log in to apply as a mentor.');

  const fullName = sanitizeTextInput(input.fullName, 120);
  const headline = sanitizeTextInput(input.headline, 140);
  const domain = sanitizeTextInput(input.domain, 120);
  const qualifications = sanitizeTextInput(input.qualifications, 1000);
  const experienceDetails = sanitizeTextInput(input.experienceDetails, 2000);
  const bio = sanitizeTextInput(input.bio, 2000);

  if (fullName.length < 2 || headline.length < 4 || domain.length < 2 || qualifications.length < 4) {
    throw new Error('Please complete your name, headline, domain, and qualifications.');
  }

  let safePortfolioUrl: string | undefined;
  if (input.portfolioUrl?.trim()) {
    const validated = sanitizeExternalUrl(input.portfolioUrl);
    if (!validated) throw new Error('Portfolio URL must be a valid https:// URL.');
    safePortfolioUrl = validated;
  }

  let safeLinkedinUrl: string | undefined;
  if (input.linkedinUrl?.trim()) {
    const validated = sanitizeExternalUrl(input.linkedinUrl);
    if (!validated) throw new Error('LinkedIn URL must be a valid https:// URL.');
    safeLinkedinUrl = validated;
  }

  const safeAvatarUrl =
    input.avatarUrl?.trim() &&
    (input.avatarUrl.startsWith('data:image/') || sanitizeExternalUrl(input.avatarUrl))
      ? input.avatarUrl.trim()
      : undefined;

  const featuredProjects = input.featuredProjects
    .map((p) => sanitizeTextInput(p, 200))
    .filter(Boolean)
    .slice(0, 10);

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('mentor_applications').insert({
      id,
      user_id: userId,
      full_name: fullName,
      headline,
      domain,
      qualifications,
      experience_years: Math.max(0, Math.floor(input.experienceYears || 0)),
      experience_details: experienceDetails,
      featured_projects: featuredProjects,
      portfolio_url: safePortfolioUrl ?? null,
      linkedin_url: safeLinkedinUrl ?? null,
      avatar_url: safeAvatarUrl ?? null,
      bio,
      status: 'pending',
    });

    if (error) throw new Error(error.message || 'Unable to submit mentor application.');
  }

  const item: MentorApplicationItem = {
    id,
    userId,
    fullName,
    headline,
    domain,
    qualifications,
    experienceYears: Math.max(0, Math.floor(input.experienceYears || 0)),
    experienceDetails,
    featuredProjects,
    portfolioUrl: safePortfolioUrl,
    linkedinUrl: safeLinkedinUrl,
    avatarUrl: safeAvatarUrl,
    bio,
    status: 'pending',
    createdAt,
  };

  writeLocalMentors([item, ...readLocalMentors()]);
  return item;
}

export async function reviewMentorApplicationAction(
  id: string,
  status: 'approved' | 'rejected',
): Promise<MentorApplicationItem[]> {
  const reviewerId = await verifyAdminOrSubadminSession();
  const reviewedAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('mentor_applications')
      .update({
        status,
        reviewed_by: reviewerId,
        reviewed_at: reviewedAt,
      })
      .eq('id', id);

    if (error) throw new Error(error.message || 'Unable to update mentor status.');
  }

  const next = readLocalMentors().map((m) =>
    m.id === id ? { ...m, status, reviewedBy: reviewerId, reviewedAt } : m,
  );
  writeLocalMentors(next);
  return fetchAllMentorApplications();
}
