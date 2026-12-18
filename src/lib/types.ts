export type UserRole = 'user' | 'subadmin' | 'admin';

export interface AdminPermissions {
  can_moderate_projects?: boolean;
  can_manage_banners?: boolean;
  can_manage_news?: boolean;
  can_manage_opportunities?: boolean;
  can_approve_mentors?: boolean;
  can_view_analytics?: boolean;
  can_manage_store?: boolean;
}

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type ProjectStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'rejected'
  | 'archived';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'url'
  | 'number'
  | 'boolean'
  | 'select'
  | 'multi_select'
  | 'list'
  | 'key_value_list'
  | 'asset_image'
  | 'asset_file'
  | 'asset_video'
  | 'code_snippet';

export interface ProfileSummary {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: UserRole;
  admin_permissions?: AdminPermissions;
  institute?: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon_name: string | null;
  display_order: number;
}

export interface ProjectType {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon_name: string | null;
}

export interface ValidationRules {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  options?: string[];
  allowedMimes?: string[];
  maxBytes?: number;
  maxItems?: number;
}

export interface ProjectTypeField {
  id: string;
  project_type_id: string;
  field_key: string;
  label: string;
  field_type: FieldType;
  is_required: boolean;
  validation_rules: ValidationRules;
  display_section: string;
  display_order: number;
  placeholder: string | null;
  help_text: string | null;
  is_filterable: boolean;
}

export interface ProjectStep {
  step_number: number;
  title: string;
  content: string;
}

export interface ProjectFieldSectionItem {
  field_key: string;
  label: string;
  field_type: FieldType;
  display_section: string;
  value: string | string[] | Array<{ key: string; value: string }> | boolean | number;
}

export interface BomItem {
  name: string;
  specs?: string;
  qty: string;
  price?: string;
  link?: string;
}

export type ProjectMediaCategory =
  | 'wiring_circuit'
  | 'hardware_build'
  | 'screenshot'
  | 'other';

export interface ProjectMediaItem {
  id: string;
  url: string;
  category: ProjectMediaCategory;
  caption?: string;
}

export interface PublicProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  difficulty: DifficultyLevel;
  status: ProjectStatus;
  category: Category;
  project_type: ProjectType;
  author: ProfileSummary;
  technologies: string[];
  thumbnail_url: string | null;
  repo_url: string | null;
  live_url: string | null;
  view_count: number;
  rating_avg: number;
  rating_count: number;
  published_at: string;
  steps: ProjectStep[];
  type_fields: ProjectFieldSectionItem[];
  isCurated?: boolean;
  originalAuthor?: string;
  sourceRepoUrl?: string;
  engine_schema_slug?: string;
  block_values?: Record<string, unknown>;
  universal_metadata?: {
    estimatedBuildTime?: string;
    estimatedBudget?: string;
    isOpenSource?: boolean;
    lookingForCollaborators?: boolean;
    openRolesNeeded?: string[];
    feedbackFocus?: string;
    coBuilders?: Array<{ name: string; role: string }>;
    remixedFrom?: string;
    replicationCount?: number;
    interactiveEmbed?: {
      provider: string;
      label: string;
      originalUrl: string;
      embedUrl: string | null;
      thumbnailUrl: string | null;
      isEmbeddable: boolean;
    };
    bom?: BomItem[];
    mediaGallery?: ProjectMediaItem[];
    videoType?: 'embed' | 'upload' | null;
    videoUrl?: string | null;
    videoCaption?: string | null;
  };
}
