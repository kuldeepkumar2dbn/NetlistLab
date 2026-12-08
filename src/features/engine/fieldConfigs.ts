import { SAMPLE_PROJECT_TYPES } from '../../data/sampleCatalog';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { ProjectType, ProjectTypeField } from '../../lib/types';

export const ENGINE_SECTION_TITLES: Record<string, string> = {
  overview: 'Project Overview',
  case_study: 'Case Study & Engineering Analysis',
  technical: 'Technical Specifications',
  media: 'Media & Demonstrations',
  outcomes: 'Challenges, Results & Future Work',
  details: 'Additional Details',
};

/**
 * Fallback field definitions matching supabase/seed.sql so the Universal Project Engine
 * can be previewed and tested locally even before connecting a live Supabase project.
 */
export const FALLBACK_PROJECT_TYPE_FIELDS: Record<string, ProjectTypeField[]> = {
  electronics: [
    {
      id: 'f-elec-1',
      project_type_id: 'type-electronics',
      field_key: 'working_principle',
      label: 'Working Principle',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 20, maxLength: 5000 },
      display_section: 'overview',
      display_order: 1,
      placeholder: 'Explain how the circuit operates...',
      help_text: 'Describe signal flow, power stages, and core behavior.',
      is_filterable: false,
    },
    {
      id: 'f-elec-2',
      project_type_id: 'type-electronics',
      field_key: 'components_list',
      label: 'Components List (BOM)',
      field_type: 'key_value_list',
      is_required: true,
      validation_rules: { maxItems: 100 },
      display_section: 'technical',
      display_order: 2,
      placeholder: 'Component | Quantity / Spec',
      help_text: 'List resistors, ICs, sensors, and power parts.',
      is_filterable: false,
    },
    {
      id: 'f-elec-3',
      project_type_id: 'type-electronics',
      field_key: 'wiring_instructions',
      label: 'Wiring Instructions',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 10, maxLength: 5000 },
      display_section: 'technical',
      display_order: 3,
      placeholder: 'Pin-to-pin connections...',
      help_text: 'Specify exact GPIO/pin connections and pull-ups.',
      is_filterable: false,
    },
    {
      id: 'f-elec-4',
      project_type_id: 'type-electronics',
      field_key: 'hardware_requirements',
      label: 'Hardware & Tools Required',
      field_type: 'list',
      is_required: false,
      validation_rules: { maxItems: 30 },
      display_section: 'technical',
      display_order: 4,
      placeholder: 'Soldering iron, multimeter...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-elec-5',
      project_type_id: 'type-electronics',
      field_key: 'demo_video_url',
      label: 'Demonstration Video URL',
      field_type: 'url',
      is_required: false,
      validation_rules: {},
      display_section: 'media',
      display_order: 5,
      placeholder: 'https://youtube.com/watch?v=...',
      help_text: 'Optional YouTube or Vimeo link.',
      is_filterable: false,
    },
    {
      id: 'f-elec-cs-1',
      project_type_id: 'type-electronics',
      field_key: 'problem_statement',
      label: 'Problem Statement',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 3000 },
      display_section: 'case_study',
      display_order: 6,
      placeholder: 'What real-world problem does this hardware build solve?',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-elec-cs-2',
      project_type_id: 'type-electronics',
      field_key: 'results_testing',
      label: 'Results & Testing',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 4000 },
      display_section: 'outcomes',
      display_order: 7,
      placeholder: 'Share bench measurements, power draw, or field test results...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-elec-cs-3',
      project_type_id: 'type-electronics',
      field_key: 'future_improvements',
      label: 'Future Improvements',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 3000 },
      display_section: 'outcomes',
      display_order: 8,
      placeholder: 'Planned PCB revisions or firmware upgrades...',
      help_text: null,
      is_filterable: false,
    },
  ],
  'website-app': [
    {
      id: 'f-web-1',
      project_type_id: 'type-website',
      field_key: 'main_features',
      label: 'Main Features',
      field_type: 'list',
      is_required: true,
      validation_rules: { maxItems: 20 },
      display_section: 'overview',
      display_order: 1,
      placeholder: 'Add a key feature...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-web-2',
      project_type_id: 'type-website',
      field_key: 'development_explanation',
      label: 'Development & Architecture Explanation',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 20, maxLength: 8000 },
      display_section: 'technical',
      display_order: 2,
      placeholder: 'Explain your architecture, state management, and API design...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-web-3',
      project_type_id: 'type-website',
      field_key: 'challenges_faced',
      label: 'Challenges Faced',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 4000 },
      display_section: 'outcomes',
      display_order: 3,
      placeholder: 'Describe technical bottlenecks and how you solved them...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-web-4',
      project_type_id: 'type-website',
      field_key: 'learning_outcomes',
      label: 'Learning Outcomes',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 4000 },
      display_section: 'outcomes',
      display_order: 4,
      placeholder: 'What did you learn building this?',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-web-5',
      project_type_id: 'type-website',
      field_key: 'ai_tools_used',
      label: 'AI Tools Used During Development',
      field_type: 'boolean',
      is_required: false,
      validation_rules: {},
      display_section: 'technical',
      display_order: 5,
      placeholder: null,
      help_text: 'Optional disclosure of AI-assisted coding tools.',
      is_filterable: true,
    },
    {
      id: 'f-web-cs-1',
      project_type_id: 'type-website',
      field_key: 'problem_statement',
      label: 'Problem Statement & Objective',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 3000 },
      display_section: 'case_study',
      display_order: 6,
      placeholder: 'What user pain point did you target and what was your goal?',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-web-cs-2',
      project_type_id: 'type-website',
      field_key: 'future_improvements',
      label: 'Future Improvements',
      field_type: 'markdown',
      is_required: false,
      validation_rules: { maxLength: 3000 },
      display_section: 'outcomes',
      display_order: 7,
      placeholder: 'Planned features, performance optimizations, or integrations...',
      help_text: null,
      is_filterable: false,
    },
  ],
  'ai-project': [
    {
      id: 'f-ai-1',
      project_type_id: 'type-ai',
      field_key: 'ai_models_used',
      label: 'AI Models & Frameworks Used',
      field_type: 'list',
      is_required: true,
      validation_rules: { maxItems: 20 },
      display_section: 'technical',
      display_order: 1,
      placeholder: 'e.g., PyTorch, Gemini API, YOLOv8...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-ai-2',
      project_type_id: 'type-ai',
      field_key: 'input_output_examples',
      label: 'Input & Output Examples',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 15, maxLength: 5000 },
      display_section: 'overview',
      display_order: 2,
      placeholder: 'Show sample inputs and model outputs...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-ai-3',
      project_type_id: 'type-ai',
      field_key: 'main_features',
      label: 'Main Features',
      field_type: 'list',
      is_required: true,
      validation_rules: { maxItems: 20 },
      display_section: 'overview',
      display_order: 3,
      placeholder: 'Key capability...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-ai-4',
      project_type_id: 'type-ai',
      field_key: 'implementation_details',
      label: 'Implementation Details',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 20, maxLength: 8000 },
      display_section: 'technical',
      display_order: 4,
      placeholder: 'Explain training/fine-tuning, prompts, or inference pipeline...',
      help_text: null,
      is_filterable: false,
    },
  ],
  robotics: [
    {
      id: 'f-rob-1',
      project_type_id: 'type-robotics',
      field_key: 'sensors_actuators',
      label: 'Sensors & Actuators',
      field_type: 'key_value_list',
      is_required: true,
      validation_rules: { maxItems: 50 },
      display_section: 'technical',
      display_order: 1,
      placeholder: 'Sensor/Actuator | Spec',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-rob-2',
      project_type_id: 'type-robotics',
      field_key: 'mechanical_overview',
      label: 'Mechanical & Control Overview',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 20, maxLength: 5000 },
      display_section: 'technical',
      display_order: 2,
      placeholder: 'Describe chassis, kinematics, and control loop...',
      help_text: null,
      is_filterable: false,
    },
  ],
  software: [
    {
      id: 'f-sw-1',
      project_type_id: 'type-software',
      field_key: 'main_features',
      label: 'Main Features',
      field_type: 'list',
      is_required: true,
      validation_rules: { maxItems: 20 },
      display_section: 'overview',
      display_order: 1,
      placeholder: 'Add a key feature...',
      help_text: null,
      is_filterable: false,
    },
    {
      id: 'f-sw-2',
      project_type_id: 'type-software',
      field_key: 'installation_usage',
      label: 'Installation & Usage',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 10, maxLength: 5000 },
      display_section: 'technical',
      display_order: 2,
      placeholder: 'CLI commands, environment setup, or build instructions...',
      help_text: null,
      is_filterable: false,
    },
  ],
};

export async function fetchProjectTypes(): Promise<ProjectType[]> {
  if (!isSupabaseConfigured || !supabase) {
    return SAMPLE_PROJECT_TYPES;
  }
  const { data, error } = await supabase
    .from('project_types')
    .select('id, slug, name, description, icon_name')
    .eq('is_active', true)
    .order('name');

  if (error || !data || data.length === 0) {
    return SAMPLE_PROJECT_TYPES;
  }
  return data as ProjectType[];
}

export async function fetchFieldsForProjectType(
  projectType: ProjectType,
): Promise<ProjectTypeField[]> {
  if (!isSupabaseConfigured || !supabase) {
    return FALLBACK_PROJECT_TYPE_FIELDS[projectType.slug] ?? [];
  }

  const { data, error } = await supabase
    .from('project_type_fields')
    .select(
      'id, project_type_id, field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text, is_filterable',
    )
    .eq('project_type_id', projectType.id)
    .eq('is_active', true)
    .order('display_order');

  if (error || !data) {
    return FALLBACK_PROJECT_TYPE_FIELDS[projectType.slug] ?? [];
  }
  return data as ProjectTypeField[];
}
