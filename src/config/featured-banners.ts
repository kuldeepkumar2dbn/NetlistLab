export type BannerSlideType = 'trending' | 'website' | 'hardware' | 'sponsored';

export interface FeaturedBannerItem {
  id: string;
  type: BannerSlideType;
  badgeLabel: string;
  cornerLabel: string;
  title: string;
  summary: string;
  imageUrl: string;
  authorName: string;
  authorUsername: string;
  tags: string[];
  ctaText: string;
  ctaLink: string;
  active: boolean;
}

export const FEATURED_BANNERS: FeaturedBannerItem[] = [
  {
    id: 'banner-esp32-voice-hub',
    type: 'trending',
    badgeLabel: 'Trending Build',
    cornerLabel: 'Hardware · IoT',
    title: 'Offline/Online ESP32-S3 Voice Home Automation Hub',
    summary:
      'Dual-mode local wake-word and Gemini-assisted smart home controller driving 4 opto-isolated relays with sub-150ms response.',
    imageUrl: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=80',
    authorName: 'Aarav Mehta',
    authorUsername: 'aarav-embedded',
    tags: ['ESP32-S3', 'VC-02', 'Gemini API', 'Relays'],
    ctaText: 'View Build →',
    ctaLink: '/projects/smart-home-esp32-energy-node',
    active: true,
  },
  {
    id: 'banner-study-tracker-pro',
    type: 'website',
    badgeLabel: 'Featured Website',
    cornerLabel: 'AI Web App',
    title: 'Study Tracker Pro — Encrypted Exam Analytics & AI Diagnostics',
    summary:
      'Zero-knowledge client-encrypted study planner with AI weak-topic diagnostics and adaptive spaced repetition deployed on free-tier edge.',
    imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    authorName: 'Maya Lin',
    authorUsername: 'maya-lin',
    tags: ['Next.js', 'AES-256', 'Vercel', 'AI'],
    ctaText: 'Live Preview →',
    ctaLink: '/projects/devflow-open-issue-triage-app',
    active: true,
  },
  {
    id: 'banner-lidar-rover',
    type: 'hardware',
    badgeLabel: 'Robotics & Embedded',
    cornerLabel: 'Robotics · SLAM',
    title: 'Autonomous LiDAR Obstacle-Avoidance Rover on Raspberry Pi 5',
    summary:
      'Differential-drive mobile robot running ROS2 Nav2 and 360° RPLIDAR SLAM for real-time indoor floorplan mapping and path planning.',
    imageUrl: 'https://images.unsplash.com/photo-1561557944-6e7860d1a7eb?auto=format&fit=crop&w=1200&q=80',
    authorName: 'Aarav Mehta',
    authorUsername: 'aarav-embedded',
    tags: ['Raspberry Pi 5', 'ROS2', 'Python', 'LiDAR'],
    ctaText: 'Inspect BOM →',
    ctaLink: '/projects/ros2-lidar-mapping-rover',
    active: true,
  },
  {
    id: 'banner-esp32-s3-kit',
    type: 'sponsored',
    badgeLabel: 'Component Spotlight',
    cornerLabel: 'Dev Kit · Docs',
    title: 'ESP32-S3-N16R8 Dual Type-C Dev Kit — Pinout, Schematics & Starter Templates',
    summary:
      'Explore verified pinout diagrams, KiCad footprints, and ready-to-flash PlatformIO starter templates for dual-core Wi-Fi/BLE builds.',
    imageUrl: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=1200&q=80',
    authorName: 'NetlistLab Hardware',
    authorUsername: 'aarav-embedded',
    tags: ['16MB Flash', '8MB PSRAM', 'Hardware'],
    ctaText: 'Explore Kit →',
    ctaLink: '/explore?tech=ESP32',
    active: true,
  },
];
