import { Category, ProjectType, PublicProject } from '../lib/types';
import { buildCuratedProjects } from './curated-projects';

/**
 * Phase 2 seed catalog used for public UI development before Supabase integration in Phase 3.
 * All entries represent illustrative reference builds (no fake live user metrics).
 */
export const SAMPLE_CATEGORIES: Category[] = [
  {
    id: 'cat-engineering',
    slug: 'engineering',
    name: 'Engineering & Hardware',
    description: 'Electronics circuits, PCB designs, embedded systems, IoT nodes, and robotics builds.',
    icon_name: 'Cpu',
    display_order: 1,
  },
  {
    id: 'cat-websites',
    slug: 'websites-apps',
    name: 'Websites & Apps',
    description: 'Full-stack web applications, developer tools, SaaS products, and responsive sites.',
    icon_name: 'Globe',
    display_order: 2,
  },
  {
    id: 'cat-ai',
    slug: 'ai-projects',
    name: 'AI Projects',
    description: 'Machine learning models, RAG pipelines, computer vision, and AI-powered utilities.',
    icon_name: 'Sparkles',
    display_order: 3,
  },
  {
    id: 'cat-robotics',
    slug: 'robotics',
    name: 'Robotics',
    description: 'Autonomous rovers, robotic arms, ROS2 navigation, and sensor fusion platforms.',
    icon_name: 'Bot',
    display_order: 4,
  },
  {
    id: 'cat-software',
    slug: 'software',
    name: 'Software & CLI',
    description: 'Desktop utilities, compilers, CLI tools, libraries, and systems programming.',
    icon_name: 'Terminal',
    display_order: 5,
  },
];

export const SAMPLE_PROJECT_TYPES: ProjectType[] = [
  {
    id: 'type-electronics',
    slug: 'electronics',
    name: 'Electronics & Hardware',
    description: 'Circuits, schematics, BOMs, and wiring documentation.',
    icon_name: 'Cpu',
  },
  {
    id: 'type-website',
    slug: 'website-app',
    name: 'Website / Web App',
    description: 'Live URLs, screenshots, architecture, and learning outcomes.',
    icon_name: 'Globe',
  },
  {
    id: 'type-ai',
    slug: 'ai-project',
    name: 'AI Project',
    description: 'Models, input/output examples, and implementation notes.',
    icon_name: 'Sparkles',
  },
  {
    id: 'type-robotics',
    slug: 'robotics',
    name: 'Robotics',
    description: 'Mechanical design, sensors, actuators, and control loops.',
    icon_name: 'Bot',
  },
  {
    id: 'type-software',
    slug: 'software',
    name: 'Software & CLI',
    description: 'Architecture, installation, and source repository.',
    icon_name: 'Terminal',
  },
];

export const SAMPLE_TECHNOLOGIES: string[] = [
  'ESP32',
  'KiCad',
  'C++',
  'React',
  'TypeScript',
  'Tailwind CSS',
  'Python',
  'PyTorch',
  'FastAPI',
  'ROS2',
  'PostgreSQL',
  'MQTT',
];

export const SAMPLE_PROJECTS: PublicProject[] = [
  ...buildCuratedProjects(SAMPLE_CATEGORIES, SAMPLE_PROJECT_TYPES),
  {
    id: 'proj-1',
    slug: 'esp32-solar-weather-station',
    title: 'ESP32 Solar-Powered LoRa Weather Station',
    summary:
      'Low-power environmental telemetry node using ESP32-S3, BME280, and LiFePO4 solar charging with MQTT dashboarding.',
    description:
      'Built an autonomous outdoor weather station designed to run indefinitely on a 6W solar panel and a single 18650 LiFePO4 cell. The firmware enters deep sleep between 5-minute sensor reads, drawing under 45 µA in sleep mode.',
    difficulty: 'intermediate',
    status: 'published',
    category: SAMPLE_CATEGORIES[0]!,
    project_type: SAMPLE_PROJECT_TYPES[0]!,
    author: {
      id: 'user-1',
      username: 'aarav-embedded',
      display_name: 'Aarav Mehta',
      avatar_url: null,
      role: 'user',
      institute: 'IIT Bombay',
    },
    technologies: ['ESP32', 'KiCad', 'C++', 'MQTT'],
    thumbnail_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/esp32-solar-weather',
    live_url: null,
    view_count: 412,
    rating_avg: 4.8,
    rating_count: 14,
    published_at: '2026-11-20T10:00:00Z',
    engine_schema_slug: 'arduino-rpi-mcu',
    universal_metadata: {
      estimatedBuildTime: '14 hours',
      estimatedBudget: 'Under ₹1,000',
      isOpenSource: true,
      lookingForCollaborators: true,
      openRolesNeeded: ['PCB Layout', 'Solar Enclosure CAD'],
      feedbackFocus: 'Circuit/Wiring Check',
      coBuilders: [{ name: 'Maya Lin', role: 'MQTT Dashboard' }],
    },
    block_values: {
      hardware_specs: [
        { key: 'Board / Controller', value: 'ESP32-S3-WROOM-1' },
        { key: 'IDE / Framework', value: 'PlatformIO + Arduino Core' },
        { key: 'Required Libraries & Versions', value: 'PubSubClient@2.8, Adafruit_BME280@2.2.4' },
        { key: 'Power Requirements', value: '3.7V LiFePO4 + 6W Solar MPPT (45 µA deep sleep)' },
      ],
      bom_table: [
        { name: 'ESP32-S3 DevKit', qty: '1', specs: 'N16R8', price: '450', link: 'https://www.espressif.com' },
        { name: 'BME280 Sensor', qty: '1', specs: 'I2C 3.3V', price: '220', link: 'https://www.bosch-sensortec.com' },
        { name: 'CN3065 Solar Charger', qty: '1', specs: 'MPPT 5V-6V', price: '180', link: '' },
      ],
      pinout_table: [
        { board_pin: 'GPIO 8', component_pin: 'BME280 SDA', signal: 'I2C Data (4.7kΩ pull-up)' },
        { board_pin: 'GPIO 9', component_pin: 'BME280 SCL', signal: 'I2C Clock (4.7kΩ pull-up)' },
        { board_pin: '3V3 / GND', component_pin: 'BME280 VCC / GND', signal: 'Regulated 3.3V power' },
      ],
      simulator_embed: { mode: 'simulator', url: 'https://wokwi.com/projects/322577683855704658' },
      hardware_file_vault: [
        { name: 'weather_station_schematic.pdf', kind: 'Schematic PDF', size: '420 KB', url: 'https://github.com/example/esp32-solar-weather' },
        { name: 'enclosure_v1.stl', kind: '3D STL', size: '1.8 MB', url: 'https://github.com/example/esp32-solar-weather' },
      ],
      hardware_troubleshooting: [
        {
          title: 'Brownout detector triggered on Wi-Fi TX spikes',
          content: 'Added a 470µF low-ESR electrolytic capacitor across the 3.3V rail close to the ESP32-S3 module.',
        },
        {
          title: 'I2C bus lockup after deep sleep wake',
          content: 'Called Wire.begin(8, 9) explicitly after waking from RTC timer and added 4.7kΩ pull-ups.',
        },
      ],
    },
    steps: [
      {
        step_number: 1,
        title: 'Design the power & sensor schematic',
        content: 'Wired the CN3065 solar MPPT charger to the LiFePO4 protection circuit and connected BME280 over I2C (GPIO 8/9).',
      },
      {
        step_number: 2,
        title: 'Flash deep-sleep MQTT firmware',
        content: 'Configured Wi-Fi fast-connect with static IP to reduce active wake time under 1.2 seconds per cycle.',
      },
    ],
    type_fields: [
      {
        field_key: 'components_list',
        label: 'Bill of Materials (Components)',
        field_type: 'key_value_list',
        display_section: 'technical',
        value: [
          { key: 'ESP32-S3-WROOM-1', value: '1x Main MCU' },
          { key: 'BME280 Breakout', value: '1x Temp/Humidity/Pressure' },
          { key: '6V 6W Solar Panel', value: '1x Power input' },
          { key: 'LiFePO4 18650 + CN3065', value: '1x Battery & MPPT charger' },
        ],
      },
      {
        field_key: 'working_principle',
        label: 'Working Principle',
        field_type: 'markdown',
        display_section: 'overview',
        value:
          'The ESP32 wakes from RTC timer, samples the BME280 over I2C, publishes a compact JSON payload to the MQTT broker, and immediately returns to deep sleep.',
      },
      {
        field_key: 'wiring_instructions',
        label: 'Wiring Instructions',
        field_type: 'markdown',
        display_section: 'technical',
        value: 'Connect BME280 SDA -> GPIO8, SCL -> GPIO9, VCC -> 3.3V, GND -> GND. Add 4.7kΩ pull-ups on SDA/SCL.',
      },
    ],
  },
  {
    id: 'proj-2',
    slug: 'devflow-open-issue-triage-app',
    title: 'DevFlow — Open Source Issue Triage & Roadmap App',
    summary:
      'Responsive web application for engineering teams to prioritize bug reports, track milestones, and publish changelogs.',
    description:
      'DevFlow streamlines how small software teams triage incoming GitHub issues and communicate release progress to users. Built with strict TypeScript, accessible keyboard shortcuts, and server-side validation.',
    difficulty: 'intermediate',
    status: 'published',
    category: SAMPLE_CATEGORIES[1]!,
    project_type: SAMPLE_PROJECT_TYPES[1]!,
    author: {
      id: 'user-2',
      username: 'maya-lin',
      display_name: 'Maya Lin',
      avatar_url: null,
      role: 'user',
      institute: 'NIT Trichy',
    },
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL'],
    thumbnail_url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/devflow-triage',
    live_url: 'https://example.com/devflow',
    view_count: 589,
    rating_avg: 4.7,
    rating_count: 19,
    published_at: '2026-11-28T14:30:00Z',
    engine_schema_slug: 'ai-websites-apps',
    universal_metadata: {
      estimatedBuildTime: '3 weekends',
      estimatedBudget: 'Free',
      isOpenSource: true,
      lookingForCollaborators: false,
      feedbackFocus: 'Architecture Review',
    },
    block_values: {
      ai_stack_specs: [
        { key: 'AI Tools Used', value: 'Cursor, Gemini, Claude' },
        { key: 'Deployment Stack', value: 'React + TypeScript + Vite + Vercel + Supabase' },
        { key: 'Monthly Hosting Cost', value: 'Free Tier / $0' },
      ],
      what_i_architected:
        'Designed the normalized PostgreSQL RLS policies for multi-tenant workspaces, replaced naive optimistic updates with versioned mutations, and audited all external URL inputs.',
      live_preview_embed: { mode: 'desktop', url: 'https://example.com/devflow' },
      prompts_rules_vault: [
        {
          title: 'RLS Security Guardrails Prompt',
          content: 'Ensure every public table enables Row Level Security and validates ownership on INSERT/UPDATE/DELETE using auth.uid().',
        },
      ],
      build_timeline: [
        { version: 'v0.1', date: '2026-11-10', notes: 'Initial schema & keyboard triage board.' },
        { version: 'v1.0', date: '2026-11-28', notes: 'Public milestone pages and RLS hardening.' },
      ],
    },
    steps: [
      {
        step_number: 1,
        title: 'Model workspace & issue schema',
        content: 'Designed normalized PostgreSQL tables with row-level security for multi-tenant team workspaces.',
      },
      {
        step_number: 2,
        title: 'Implement keyboard-first triage board',
        content: 'Added accessible focus management and optimistic status transitions with Zod validation.',
      },
    ],
    type_fields: [
      {
        field_key: 'main_features',
        label: 'Main Features',
        field_type: 'list',
        display_section: 'overview',
        value: [
          'Keyboard-driven issue triage queue',
          'Public milestone & changelog pages',
          'Role-based team permissions',
        ],
      },
      {
        field_key: 'challenges_faced',
        label: 'Challenges Faced',
        field_type: 'markdown',
        display_section: 'outcomes',
        value: 'Preventing stale optimistic updates when two maintainers edit the same issue priority simultaneously.',
      },
      {
        field_key: 'learning_outcomes',
        label: 'Learning Outcomes',
        field_type: 'markdown',
        display_section: 'outcomes',
        value: 'Gained deep experience with PostgreSQL RLS policies and accessible modal focus trapping.',
      },
      {
        field_key: 'ai_tools_used',
        label: 'AI Tools Used',
        field_type: 'boolean',
        display_section: 'technical',
        value: true,
      },
    ],
  },
  {
    id: 'proj-3',
    slug: 'pcb-defect-vision-inspector',
    title: 'PCB Solder Defect Vision Inspector',
    summary:
      'Computer vision inspection tool that detects missing components and solder bridges on custom PCBs in real time.',
    description:
      'Trained a lightweight object detection model on 2,400 annotated macro PCB images to flag tombstoning, solder bridges, and missing SMD resistors during small-batch assembly.',
    difficulty: 'advanced',
    status: 'published',
    category: SAMPLE_CATEGORIES[2]!,
    project_type: SAMPLE_PROJECT_TYPES[2]!,
    author: {
      id: 'user-3',
      username: 'rohan-cv',
      display_name: 'Rohan Kulkarni',
      avatar_url: null,
      role: 'user',
      institute: 'BITS Pilani',
    },
    technologies: ['Python', 'PyTorch', 'FastAPI', 'React'],
    thumbnail_url: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/pcb-defect-inspector',
    live_url: 'https://example.com/pcb-inspector',
    view_count: 734,
    rating_avg: 4.9,
    rating_count: 22,
    published_at: '2026-12-01T09:15:00Z',
    universal_metadata: {
      estimatedBuildTime: '22 hours',
      estimatedBudget: '₹1,000–₹5,000',
      isOpenSource: true,
      lookingForCollaborators: true,
      openRolesNeeded: ['Dataset Annotator', 'Edge Inference Optimization'],
      feedbackFocus: 'Architecture Review',
      replicationCount: 18,
    },
    steps: [
      {
        step_number: 1,
        title: 'Curate & augment macro PCB dataset',
        content: 'Captured consistent ring-lit board images and applied rotation/exposure augmentations.',
      },
      {
        step_number: 2,
        title: 'Serve ONNX inference via FastAPI',
        content: 'Exported weights to ONNX Runtime for sub-40ms inference on CPU.',
      },
    ],
    type_fields: [
      {
        field_key: 'ai_models_used',
        label: 'AI Models & Frameworks',
        field_type: 'list',
        display_section: 'technical',
        value: ['YOLOv8n (custom fine-tuned)', 'ONNX Runtime', 'OpenCV'],
      },
      {
        field_key: 'input_output_examples',
        label: 'Input & Output Examples',
        field_type: 'markdown',
        display_section: 'overview',
        value:
          '**Input:** 1280x720 top-down PCB photo.\n**Output:** Bounding boxes with defect class (`solder_bridge`, `missing_part`) and confidence score.',
      },
    ],
  },
  {
    id: 'proj-4',
    slug: 'ros2-lidar-mapping-rover',
    title: 'ROS2 Indoor SLAM Mapping Rover',
    summary:
      'Differential-drive mobile robot using 2D LiDAR and ROS2 Nav2 for autonomous indoor floorplan mapping.',
    description:
      'An educational robotics platform built on aluminum extrusion with wheel encoders, an RPLIDAR A1, and a Raspberry Pi running ROS2 Humble for real-time SLAM.',
    difficulty: 'advanced',
    status: 'published',
    category: SAMPLE_CATEGORIES[3]!,
    project_type: SAMPLE_PROJECT_TYPES[3]!,
    author: {
      id: 'user-1',
      username: 'aarav-embedded',
      display_name: 'Aarav Mehta',
      avatar_url: null,
      role: 'user',
      institute: 'IIT Bombay',
    },
    technologies: ['ROS2', 'C++', 'Python'],
    thumbnail_url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/ros2-slam-rover',
    live_url: null,
    view_count: 318,
    rating_avg: 4.6,
    rating_count: 9,
    published_at: '2026-11-15T16:00:00Z',
    universal_metadata: {
      estimatedBuildTime: '30 hours',
      estimatedBudget: '₹5,000+',
      isOpenSource: true,
      lookingForCollaborators: false,
      feedbackFocus: 'Architecture Review',
      replicationCount: 11,
    },
    steps: [
      {
        step_number: 1,
        title: 'Assemble differential chassis & encoders',
        content: 'Mounted 12V DC geared motors with quadrature encoders connected to an STM32 motor controller.',
      },
    ],
    type_fields: [
      {
        field_key: 'sensors_actuators',
        label: 'Sensors & Actuators',
        field_type: 'key_value_list',
        display_section: 'technical',
        value: [
          { key: 'RPLIDAR A1M8', value: '360° 2D laser scanner' },
          { key: 'JGA25-370 Motors', value: '2x 12V with Hall encoders' },
        ],
      },
    ],
  },
  {
    id: 'proj-5',
    slug: 'envguard-secret-scanner-cli',
    title: 'EnvGuard — Pre-Commit Secret & Config Linter',
    summary:
      'Fast CLI utility that scans staged Git diffs for accidental API keys, private tokens, and unsafe environment defaults.',
    description:
      'Designed as a zero-dependency developer safety net that runs in under 20ms as a Git pre-commit hook to catch leaked credentials before they ever reach a remote repository.',
    difficulty: 'beginner',
    status: 'published',
    category: SAMPLE_CATEGORIES[4]!,
    project_type: SAMPLE_PROJECT_TYPES[4]!,
    author: {
      id: 'user-2',
      username: 'maya-lin',
      display_name: 'Maya Lin',
      avatar_url: null,
      role: 'user',
      institute: 'NIT Trichy',
    },
    technologies: ['TypeScript', 'Python'],
    thumbnail_url: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/envguard-cli',
    live_url: null,
    view_count: 265,
    rating_avg: 4.5,
    rating_count: 8,
    published_at: '2026-12-03T11:20:00Z',
    universal_metadata: {
      estimatedBuildTime: '6 hours',
      estimatedBudget: 'Free',
      isOpenSource: true,
      lookingForCollaborators: false,
      feedbackFocus: 'General Feedback',
      replicationCount: 27,
    },
    steps: [
      {
        step_number: 1,
        title: 'Install & register pre-commit hook',
        content: 'Run `npx envguard init` in any Git repository to enable staged-diff scanning.',
      },
    ],
    type_fields: [
      {
        field_key: 'main_features',
        label: 'Main Features',
        field_type: 'list',
        display_section: 'overview',
        value: [
          'Entropy + pattern matching for common API key formats',
          'Zero network calls — runs 100% locally',
          'CI exit-code support for GitHub Actions',
        ],
      },
    ],
  },
  {
    id: 'proj-6',
    slug: 'smart-home-esp32-energy-node',
    title: 'Smart Home ESP32 Energy & Relay Node',
    summary:
      'Wi-Fi power meter and dual-relay controller built with ESP32 and PZEM-004T under ₹1,000 for real-time appliance monitoring.',
    description:
      'A compact smart home node that measures AC voltage, current, and wattage using a non-invasive CT clamp and publishes live telemetry to a local dashboard with safe relay scheduling.',
    difficulty: 'beginner',
    status: 'published',
    category: SAMPLE_CATEGORIES[0]!,
    project_type: SAMPLE_PROJECT_TYPES[0]!,
    author: {
      id: 'user-1',
      username: 'aarav-embedded',
      display_name: 'Aarav Mehta',
      avatar_url: null,
      role: 'user',
      institute: 'IIT Bombay',
    },
    technologies: ['ESP32', 'Arduino', 'MQTT', 'C++'],
    thumbnail_url: 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=1200&q=80',
    repo_url: 'https://github.com/example/esp32-smart-energy-node',
    live_url: null,
    view_count: 589,
    rating_avg: 4.9,
    rating_count: 19,
    published_at: '2026-12-06T08:30:00Z',
    engine_schema_slug: 'arduino-rpi-mcu',
    universal_metadata: {
      estimatedBuildTime: '5 hours',
      estimatedBudget: 'Under ₹1,000',
      isOpenSource: true,
      lookingForCollaborators: true,
      openRolesNeeded: ['Home Assistant YAML', '3D DIN-Rail Case'],
      feedbackFocus: 'Circuit/Wiring Check',
      replicationCount: 34,
    },
    block_values: {
      hardware_specs: [
        { key: 'Board / Controller', value: 'ESP32-WROOM-32 DevKit' },
        { key: 'IDE / Framework', value: 'Arduino IDE 2.3 + ESPAsyncWebServer' },
        { key: 'Required Libraries & Versions', value: 'PZEM004Tv30@1.1.2, PubSubClient@2.8' },
        { key: 'Power Requirements', value: '5V 1A isolated buck module' },
      ],
      bom_table: [
        { name: 'ESP32 DevKit V1', qty: '1', specs: '38-pin Wi-Fi/BLE', price: '380', link: '' },
        { name: 'PZEM-004T v3.0 + CT', qty: '1', specs: '100A AC meter', price: '420', link: '' },
        { name: '2-Channel 5V Relay', qty: '1', specs: 'Opto-isolated', price: '140', link: '' },
      ],
      simulator_embed: { mode: 'simulator', url: 'https://wokwi.com/projects/322577683855704658' },
    },
    steps: [
      {
        step_number: 1,
        title: 'Wire PZEM-004T UART to ESP32 Serial2',
        content: 'Connect TX/RX through a 3.3V logic level shifter to GPIO16 and GPIO17.',
      },
    ],
    type_fields: [],
  },
];
