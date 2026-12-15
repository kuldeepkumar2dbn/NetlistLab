const envSiteUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_SITE_URL as string | undefined) ||
      (import.meta.env.NEXT_PUBLIC_SITE_URL as string | undefined)
    : undefined;

export const SITE_CONFIG = {
  name: 'NetlistLab',
  alternateName: 'Netlist Lab',
  shortName: 'NetlistLab',
  url: envSiteUrl || 'https://www.netlistlab.com',
  tagline: 'Where Hardware, Software & AI Builders Showcase Real Work',
  subTagline: 'Build • Showcase • Collaborate',
  description:
    'Publish, document, and discover real-world electronics, embedded systems, robotics, websites, software, and AI projects—built for students, engineers, and recruiters.',
  defaultTitle: 'NetlistLab — Universal Project Showcase for Hardware, Software & AI',
  titleTemplate: '%s | NetlistLab',
} as const;
