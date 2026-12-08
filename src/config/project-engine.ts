import type { DifficultyLevel } from '../lib/types.ts';

export type EngineBlockType =
  | 'key_value_specs'
  | 'structured_table'
  | 'embed_viewer'
  | 'file_vault'
  | 'accordion_list'
  | 'timeline_log'
  | 'markdown_field';

export type BudgetTier = 'Free' | 'Under ₹1,000' | '₹1,000–₹5,000' | '₹5,000+';

export type FeedbackFocus =
  | 'General Feedback'
  | 'Architecture Review'
  | 'Circuit/Wiring Check'
  | 'UI/UX Critique';

export interface TableColumnConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'url';
  placeholder?: string;
}

export interface EngineBlockConfig {
  id: string;
  type: EngineBlockType;
  label: string;
  description?: string;
  required?: boolean;
  /** Used by key_value_specs */
  presetKeys?: Array<{ key: string; placeholder: string }>;
  /** Used by structured_table */
  columns?: TableColumnConfig[];
  sumColumnKey?: string;
  sumLabel?: string;
  /** Used by embed_viewer */
  embedModes?: Array<'desktop' | 'mobile' | 'simulator' | 'video'>;
  /** Used by file_vault */
  acceptedExtensions?: string[];
  /** Used by accordion_list */
  itemLabels?: { title: string; content: string };
}

export interface CategoryEngineSchema {
  slug: string;
  name: string;
  description: string;
  blocks: EngineBlockConfig[];
}

export interface UniversalMetadata {
  difficulty: DifficultyLevel;
  estimatedBuildTime: string;
  estimatedBudget: BudgetTier;
  isOpenSource: boolean;
  lookingForCollaborators: boolean;
  openRolesNeeded: string[];
  feedbackFocus: FeedbackFocus;
  coBuilders: Array<{ name: string; role: string }>;
  remixedFrom: string;
}

export type BlockValueMap = Record<string, unknown>;

export const BUDGET_OPTIONS: BudgetTier[] = [
  'Free',
  'Under ₹1,000',
  '₹1,000–₹5,000',
  '₹5,000+',
];

export const FEEDBACK_FOCUS_OPTIONS: FeedbackFocus[] = [
  'General Feedback',
  'Architecture Review',
  'Circuit/Wiring Check',
  'UI/UX Critique',
];

export const CATEGORY_ENGINE_SCHEMAS: Record<string, CategoryEngineSchema> = {
  'ai-websites-apps': {
    slug: 'ai-websites-apps',
    name: 'AI-Assisted Websites & Apps',
    description:
      'Full-stack web apps built with AI coding tools, highlighting human architecture, live previews, and prompt workflows.',
    blocks: [
      {
        id: 'ai_stack_specs',
        type: 'key_value_specs',
        label: 'AI Tools & Deployment Stack',
        description: 'Document the AI tools, hosting stack, and monthly operating cost.',
        required: true,
        presetKeys: [
          { key: 'AI Tools Used', placeholder: 'e.g., Cursor, Gemini, Claude, v0, Bolt' },
          { key: 'Deployment Stack', placeholder: 'e.g., React + Vite + Vercel + Supabase' },
          { key: 'Monthly Hosting Cost', placeholder: 'e.g., Free Tier / $0' },
        ],
      },
      {
        id: 'what_i_architected',
        type: 'markdown_field',
        label: 'What I Architected & Fixed',
        description:
          'Explain your human engineering decisions, security fixes, and architecture vs. AI-generated scaffolding.',
        required: true,
      },
      {
        id: 'live_preview_embed',
        type: 'embed_viewer',
        label: 'Live Website Preview',
        description: 'Live deployed URL with Desktop / Mobile viewport toggle.',
        embedModes: ['desktop', 'mobile'],
      },
      {
        id: 'prompts_rules_vault',
        type: 'accordion_list',
        label: 'Key Prompts & Rules Vault',
        description: 'Optional system rules or prompts shared for community learning.',
        itemLabels: { title: 'Prompt / Rule Title', content: 'Prompt or System Rule Details' },
      },
      {
        id: 'build_timeline',
        type: 'timeline_log',
        label: 'Versioned Build Milestones',
        description: 'Track major releases or iterations.',
      },
    ],
  },
  'arduino-rpi-mcu': {
    slug: 'arduino-rpi-mcu',
    name: 'Arduino, Raspberry Pi & Microcontrollers',
    description:
      'Hardware, embedded, and IoT builds with Bill of Materials, pinout tables, simulators, CAD/Gerbers, and troubleshooting logs.',
    blocks: [
      {
        id: 'hardware_specs',
        type: 'key_value_specs',
        label: 'Controller & Firmware Specifications',
        required: true,
        presetKeys: [
          { key: 'Board / Controller', placeholder: 'e.g., ESP32-S3, Arduino Uno, Raspberry Pi 5, STM32' },
          { key: 'IDE / Framework', placeholder: 'e.g., Arduino IDE, PlatformIO, ESP-IDF, MicroPython' },
          { key: 'Required Libraries & Versions', placeholder: 'e.g., PubSubClient@2.8, Adafruit_BME280@2.2.4' },
          { key: 'Power Requirements', placeholder: 'e.g., 5V USB-C / 3.7V LiFePO4 (45 µA sleep)' },
        ],
      },
      {
        id: 'bom_table',
        type: 'structured_table',
        label: 'Bill of Materials (BOM)',
        description: 'List every component with quantity and estimated price for automatic total calculation.',
        required: true,
        sumColumnKey: 'price',
        sumLabel: 'Estimated Total Cost',
        columns: [
          { key: 'name', label: 'Component Name', type: 'text', placeholder: 'ESP32-S3 DevKit' },
          { key: 'qty', label: 'Qty', type: 'number', placeholder: '1' },
          { key: 'specs', label: 'Specs / Model', type: 'text', placeholder: 'WROOM-1 N16R8' },
          { key: 'price', label: 'Est. Price (₹)', type: 'number', placeholder: '450' },
          { key: 'link', label: 'Buy / Datasheet URL', type: 'url', placeholder: 'https://...' },
        ],
      },
      {
        id: 'pinout_table',
        type: 'structured_table',
        label: 'Pinout & Wiring Table',
        description: 'Map board pins to component pins and signals.',
        columns: [
          { key: 'board_pin', label: 'Board Pin', type: 'text', placeholder: 'GPIO 8' },
          { key: 'component_pin', label: 'Component Pin', type: 'text', placeholder: 'BME280 SDA' },
          { key: 'signal', label: 'Signal / Notes', type: 'text', placeholder: 'I2C Data (4.7kΩ pull-up)' },
        ],
      },
      {
        id: 'simulator_embed',
        type: 'embed_viewer',
        label: 'Wokwi / Tinkercad Simulator or Demo Video',
        embedModes: ['simulator', 'video'],
      },
      {
        id: 'hardware_file_vault',
        type: 'file_vault',
        label: 'Hardware File Vault',
        description: 'Attach schematics, PCB/Gerber .zip, 3D .stl enclosures, or simulation files.',
        acceptedExtensions: ['.pdf', '.zip', '.stl', '.ino', '.json', '.png'],
      },
      {
        id: 'hardware_troubleshooting',
        type: 'accordion_list',
        label: 'Hardware Troubleshooting ("Mistakes I Fixed")',
        description: 'Document wiring bugs, brownouts, or library issues you resolved.',
        itemLabels: { title: 'Issue / Symptom', content: 'Root Cause & Fix' },
      },
    ],
  },
  robotics: {
    slug: 'robotics',
    name: 'Robotics & Autonomous Systems',
    description: 'Mechanical builds, sensors/actuators, control architecture, and demo videos.',
    blocks: [
      {
        id: 'robotics_specs',
        type: 'key_value_specs',
        label: 'Platform & Control Stack',
        required: true,
        presetKeys: [
          { key: 'Compute / MCU', placeholder: 'e.g., Raspberry Pi 4 + STM32' },
          { key: 'Middleware / Control', placeholder: 'e.g., ROS2 Humble, PID Loop' },
          { key: 'Power System', placeholder: 'e.g., 3S LiPo 11.1V + 5V Buck' },
        ],
      },
      {
        id: 'sensors_actuators_table',
        type: 'structured_table',
        label: 'Sensors & Actuators',
        columns: [
          { key: 'part', label: 'Sensor / Actuator', type: 'text', placeholder: 'RPLIDAR A1M8' },
          { key: 'qty', label: 'Qty', type: 'number', placeholder: '1' },
          { key: 'role', label: 'Role / Interface', type: 'text', placeholder: '2D SLAM via USB-UART' },
        ],
      },
      {
        id: 'robotics_demo',
        type: 'embed_viewer',
        label: 'Demonstration Video',
        embedModes: ['video'],
      },
    ],
  },
  software: {
    slug: 'software',
    name: 'Software, CLI & Developer Tools',
    description: 'Libraries, desktop tools, CLIs, and backend services.',
    blocks: [
      {
        id: 'software_specs',
        type: 'key_value_specs',
        label: 'Architecture & Runtime',
        required: true,
        presetKeys: [
          { key: 'Language / Runtime', placeholder: 'e.g., TypeScript / Node 22, Python 3.12, Rust' },
          { key: 'License', placeholder: 'e.g., MIT, Apache-2.0' },
          { key: 'Install Command', placeholder: 'e.g., npx my-tool' },
        ],
      },
      {
        id: 'software_faq',
        type: 'accordion_list',
        label: 'Design Decisions & Trade-offs',
        itemLabels: { title: 'Decision / Topic', content: 'Reasoning & Outcome' },
      },
      {
        id: 'software_timeline',
        type: 'timeline_log',
        label: 'Release Changelog',
      },
    ],
  },
};

export interface QualityScoreBreakdown {
  total: number;
  items: Array<{ label: string; points: number; completed: boolean }>;
}

export function getDefaultValueForBlock(block: EngineBlockConfig): unknown {
  switch (block.type) {
    case 'key_value_specs':
      return (block.presetKeys ?? []).map((p) => ({ key: p.key, value: '' }));
    case 'structured_table':
      return [];
    case 'embed_viewer':
      return { mode: block.embedModes?.[0] ?? 'desktop', url: '' };
    case 'file_vault':
    case 'accordion_list':
    case 'timeline_log':
      return [];
    case 'markdown_field':
    default:
      return '';
  }
}

export function calculateProjectQualityScore(input: {
  hasCoverImage: boolean;
  hasLiveDemoOrVideo: boolean;
  hasBomOrTechStack: boolean;
  hasDocsOrTroubleshooting: boolean;
  hasSourceLink: boolean;
}): QualityScoreBreakdown {
  const items = [
    { label: 'Cover Image / Visuals', points: 20, completed: input.hasCoverImage },
    { label: 'Live Demo / Simulator / Video', points: 20, completed: input.hasLiveDemoOrVideo },
    { label: 'BOM or Tech Stack Specs', points: 20, completed: input.hasBomOrTechStack },
    { label: 'Documentation / Troubleshooting', points: 20, completed: input.hasDocsOrTroubleshooting },
    { label: 'Source Repository Link', points: 20, completed: input.hasSourceLink },
  ];

  const total = items.reduce((sum, item) => sum + (item.completed ? item.points : 0), 0);
  return { total, items };
}
