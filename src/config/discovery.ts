export interface CuratedCollection {
  id: string;
  slug: string;
  title: string;
  description: string;
  tag: string;
  projectCountLabel: string;
  exploreQuery: string;
}

export interface BuildChallenge {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  budgetLabel: string;
  deadlineLabel: string;
  rewardLabel: string;
  isActive: boolean;
  submitCategory?: string;
  exploreQuery: string;
}

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'col-weekend-mcu',
    slug: 'weekend-esp32-arduino',
    title: 'Weekend ESP32 & Arduino Builds',
    description: 'Practical sensor nodes, weather stations, and IoT prototypes you can wire and flash in 48 hours.',
    tag: 'Hardware & IoT',
    projectCountLabel: 'ESP32 · Arduino · RPi',
    exploreQuery: '/explore?category=engineering',
  },
  {
    id: 'col-zero-cost-ai',
    slug: 'zero-cost-ai-web-apps',
    title: 'Zero-Cost AI Web Apps',
    description: 'Live-deployed web apps built with AI coding assistants on free hosting tiers with zero monthly cost.',
    tag: 'Free Tier · Live Demo',
    projectCountLabel: 'AI-Assisted · $0 Hosting',
    exploreQuery: '/explore?budget=Free&demo=1',
  },
  {
    id: 'col-final-year',
    slug: 'best-final-year-engineering',
    title: 'Best Final-Year Engineering Projects',
    description: 'Complete capstone builds with BOMs, schematics, architecture notes, and reproducible source code.',
    tag: 'Capstone Ready',
    projectCountLabel: 'Open Source · Full Docs',
    exploreQuery: '/explore?openSource=1',
  },
];

/**
 * Admin-configurable monthly build challenges.
 * Toggle `isActive` or update entries to feature a different challenge on the homepage.
 */
export const ACTIVE_BUILD_CHALLENGES: BuildChallenge[] = [
  {
    id: 'challenge-smart-home-1500',
    slug: 'smart-home-under-1500',
    title: 'Smart Home Build Under ₹1,500',
    subtitle:
      'Design and document a practical home automation, energy monitoring, or sensor node using ESP32/Arduino with a complete BOM under ₹1,500.',
    budgetLabel: 'Budget Cap: ₹1,500',
    deadlineLabel: 'Monthly Mini-Challenge',
    rewardLabel: 'Featured Badge + Verified Build',
    isActive: true,
    submitCategory: 'engineering',
    exploreQuery: '/explore?category=engineering&budget=Under+%E2%82%B91%2C000',
  },
];
