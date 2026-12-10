export type NewsBannerType = 'notice' | 'event' | 'ad';

export interface NewsBannerItem {
  id: string;
  type: NewsBannerType;
  badgeLabel: string;
  metaLabel?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaText: string;
  ctaLink: string;
  isExternal: boolean;
  active: boolean;
}

export const NEWS_BANNERS: NewsBannerItem[] = [
  {
    id: 'nb-hardware-challenge',
    type: 'notice',
    badgeLabel: 'Notice',
    metaLabel: 'Platform Update',
    title: 'NetlistLab Hardware Showcase Challenge — Submit Your ESP32 or Arduino Build Before Dec 31',
    subtitle: 'Win a Featured Build badge and spotlight placement on the NetlistLab homepage.',
    imageUrl: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?auto=format&fit=crop&w=1200&q=80',
    ctaText: 'Submit Build →',
    ctaLink: '/submit',
    isExternal: false,
    active: true,
  },
  {
    id: 'nb-esp32-s3-ad',
    type: 'ad',
    badgeLabel: 'Sponsored',
    metaLabel: 'Partner',
    title: 'ESP32-S3-N16R8 Dual Type-C Dev Kit — 16MB Flash, 8MB PSRAM for Edge AI & Voice Projects',
    subtitle: 'Pre-flashed USB-JTAG debugger with native I2S mic and 44 exposed GPIO headers.',
    imageUrl: 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=1200&q=80',
    ctaText: 'Check Specs ↗',
    ctaLink: 'https://www.espressif.com/en/products/socs/esp32-s3',
    isExternal: true,
    active: true,
  },
  {
    id: 'nb-wokwi-embeds',
    type: 'notice',
    badgeLabel: 'Notice',
    metaLabel: 'Platform Update',
    title: 'Wokwi & Tinkercad Live Embeds Are Now Live — Link Interactive Circuits Directly in Your Projects',
    subtitle: 'Paste any public Wokwi, Tinkercad, or CircuitVerse URL in /submit for instant simulation.',
    imageUrl: 'https://thumbs.wokwi.com/projects/482198320689483777/thumbnail.jpg',
    ctaText: 'Try It Now →',
    ctaLink: '/submit',
    isExternal: false,
    active: true,
  },
  {
    id: 'nb-pcb-proto-ad',
    type: 'ad',
    badgeLabel: 'Sponsored',
    metaLabel: 'Partner',
    title: 'Custom 2-Layer & 4-Layer PCB Prototyping — Fast Student Turnaround & SMD Assembly',
    subtitle: 'Upload KiCad Gerbers and BOM tables for 48-hour fabrication and student discounts.',
    imageUrl: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?auto=format&fit=crop&w=1200&q=80',
    ctaText: 'Explore Offer ↗',
    ctaLink: 'https://www.kicad.org',
    isExternal: true,
    active: true,
  },
];
