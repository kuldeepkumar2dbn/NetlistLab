import { DifficultyLevel } from '../lib/types';

export interface RoadmapStageItem {
  id: string;
  stage_order: number;
  level: DifficultyLevel;
  title: string;
  objectives: string[];
  topics: string[];
  practical_assignment: string;
  recommended_project_slugs: string[];
}

export interface RoadmapItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category_slug: string;
  stages: RoadmapStageItem[];
}

export interface ProjectIdeaItem {
  id: string;
  slug: string;
  title: string;
  category_slug: string;
  category_id: string;
  difficulty: DifficultyLevel;
  required_skills: string[];
  required_tools: string[];
  estimated_hours: number;
  learning_objectives: string[];
  suggested_implementation: string;
  expected_outcome: string;
}

export const SAMPLE_ROADMAPS: RoadmapItem[] = [
  {
    id: 'rm-embedded',
    slug: 'embedded-systems-iot',
    title: 'Embedded Systems & IoT Engineering',
    description:
      'Go from microcontroller basics and GPIO interfacing to low-power Wi-Fi/LoRa telemetry and custom PCB design.',
    category_slug: 'engineering',
    stages: [
      {
        id: 'rm-emb-1',
        stage_order: 1,
        level: 'beginner',
        title: 'Microcontroller & Digital I/O Foundations',
        objectives: ['Understand GPIO, ADC, PWM, and voltage levels', 'Read datasheets confidently'],
        topics: ['C/C++ for Embedded', 'UART, I2C, SPI buses', 'Breadboard prototyping & multimeter debugging'],
        practical_assignment: 'Build a temperature-controlled fan using an ADC sensor and PWM output.',
        recommended_project_slugs: [],
      },
      {
        id: 'rm-emb-2',
        stage_order: 2,
        level: 'intermediate',
        title: 'Connected IoT & Low-Power Firmware',
        objectives: ['Implement deep-sleep power budgeting', 'Publish telemetry securely over MQTT'],
        topics: ['ESP32 Deep Sleep & RTC', 'MQTT / TLS basics', 'LiFePO4 & Solar MPPT charging'],
        practical_assignment: 'Build an autonomous battery-powered weather node with MQTT reporting.',
        recommended_project_slugs: ['esp32-solar-weather-station'],
      },
      {
        id: 'rm-emb-3',
        stage_order: 3,
        level: 'advanced',
        title: 'Custom PCB Design & Production Firmware',
        objectives: ['Route 2-layer and 4-layer PCBs in KiCad', 'Implement OTA updates and watchdog recovery'],
        topics: ['KiCad Schematic & Layout', 'FreeRTOS tasks & queues', 'EMI/ESD protection'],
        practical_assignment: 'Design a custom KiCad carrier board for your IoT node and document bench tests.',
        recommended_project_slugs: ['esp32-solar-weather-station'],
      },
    ],
  },
  {
    id: 'rm-web',
    slug: 'modern-web-development',
    title: 'Full-Stack Web Development',
    description:
      'Master accessible frontend engineering, TypeScript, relational databases, and security-first API design.',
    category_slug: 'websites-apps',
    stages: [
      {
        id: 'rm-web-1',
        stage_order: 1,
        level: 'beginner',
        title: 'Semantic HTML, CSS & TypeScript Basics',
        objectives: ['Build responsive layouts without horizontal overflow', 'Write strict TypeScript'],
        topics: ['Flexbox & Grid', 'WCAG Accessibility', 'TypeScript types & Zod validation'],
        practical_assignment: 'Create a responsive project portfolio page with Light/Dark theme support.',
        recommended_project_slugs: [],
      },
      {
        id: 'rm-web-2',
        stage_order: 2,
        level: 'intermediate',
        title: 'React State, Auth & PostgreSQL RLS',
        objectives: ['Design normalized database schemas', 'Enforce server-side authorization with RLS'],
        topics: ['React Router & Forms', 'PostgreSQL Foreign Keys & RLS', 'OWASP Top 10 defenses'],
        practical_assignment: 'Build a multi-user issue tracker or showcase app with role-based permissions.',
        recommended_project_slugs: ['devflow-open-issue-triage-app'],
      },
    ],
  },
  {
    id: 'rm-ai',
    slug: 'ai-machine-learning',
    title: 'Applied AI & Computer Vision',
    description:
      'Learn Python data pipelines, PyTorch model fine-tuning, and low-latency inference APIs.',
    category_slug: 'ai-projects',
    stages: [
      {
        id: 'rm-ai-1',
        stage_order: 1,
        level: 'beginner',
        title: 'Python & Data Foundations',
        objectives: ['Clean and visualize structured datasets', 'Evaluate baseline models'],
        topics: ['NumPy & Pandas', 'Train/Val/Test splits', 'Precision, Recall, F1 metrics'],
        practical_assignment: 'Train and evaluate a classifier on a public dataset with clear error analysis.',
        recommended_project_slugs: [],
      },
      {
        id: 'rm-ai-2',
        stage_order: 2,
        level: 'intermediate',
        title: 'Vision & Inference Deployment',
        objectives: ['Fine-tune vision models on custom datasets', 'Serve ONNX inference via FastAPI'],
        topics: ['PyTorch & YOLOv8', 'ONNX Runtime optimization', 'FastAPI & input validation'],
        practical_assignment: 'Deploy a real-time inspection or document extraction tool.',
        recommended_project_slugs: ['pcb-defect-vision-inspector'],
      },
    ],
  },
];

export const SAMPLE_IDEAS: ProjectIdeaItem[] = [
  {
    id: 'idea-1',
    slug: 'smart-energy-meter-esp32',
    title: 'Non-Invasive AC Energy Monitor with ESP32',
    category_slug: 'engineering',
    category_id: 'cat-engineering',
    difficulty: 'intermediate',
    required_skills: ['ESP32', 'C++', 'MQTT', 'Circuit Design'],
    required_tools: ['ESP32 DevKit', 'SCT-013 Current Transformer', 'Burden Resistor', 'OLED Display'],
    estimated_hours: 18,
    learning_objectives: [
      'Sample AC waveforms safely using a CT clamp and bias circuit',
      'Compute RMS current and real-time wattage',
      'Stream telemetry to a local dashboard',
    ],
    suggested_implementation:
      'Use a voltage divider to bias the SCT-013 output to 1.65V, sample at 2 kHz via ESP32 ADC, calculate Irms, and publish JSON over MQTT.',
    expected_outcome: 'A working benchtop power monitor with live wattage readout and CSV/MQTT logging.',
  },
  {
    id: 'idea-2',
    slug: 'accessible-markdown-notes-app',
    title: 'Offline-First Engineering Lab Notebook Web App',
    category_slug: 'websites-apps',
    category_id: 'cat-websites',
    difficulty: 'beginner',
    required_skills: ['React', 'TypeScript', 'Tailwind CSS'],
    required_tools: ['Vite', 'IndexedDB / localStorage', 'Zod'],
    estimated_hours: 12,
    learning_objectives: [
      'Build keyboard-accessible split-pane markdown editing',
      'Sanitize rendered content to prevent XSS',
      'Persist structured lab notes offline',
    ],
    suggested_implementation:
      'Create a React + TypeScript app that stores dated experiment logs locally and exports clean Markdown reports.',
    expected_outcome: 'A fast, responsive lab notebook usable on desktop and tablet.',
  },
  {
    id: 'idea-3',
    slug: 'datasheet-qa-rag-assistant',
    title: 'Component Datasheet Q&A Assistant',
    category_slug: 'ai-projects',
    category_id: 'cat-ai',
    difficulty: 'advanced',
    required_skills: ['Python', 'FastAPI', 'PyTorch', 'React'],
    required_tools: ['PDF Parser', 'Vector Embeddings', 'FastAPI'],
    estimated_hours: 24,
    learning_objectives: [
      'Extract pinout tables and electrical ratings from PDF datasheets',
      'Build grounded retrieval with page citations',
    ],
    suggested_implementation:
      'Chunk uploaded PDF datasheets by section, index embeddings, and return answers with exact page/table references.',
    expected_outcome: 'An AI assistant that cites exact datasheet pages for voltage/current limits.',
  },
];
