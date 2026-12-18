export type NewsCategory =
  | 'Hardware & Chips'
  | 'AI & Hardware'
  | 'AI & Models'
  | 'Robotics & IoT'
  | 'Web & DevTools'
  | 'Engineering';

export const NEWS_UPDATED_EVENT = 'netlistlab:news-updated';

export interface NewsArticle {
  id: string;
  slug: string;
  category: NewsCategory;
  title: string;
  summary: string;
  brief: string;
  keyTakeaways: string[];
  sourceName: string;
  sourceUrl?: string;
  publishedAt: string;
  readTime: string;
  tags: string[];
  coverImage: string;
  featuredBanner?: boolean;
  bannerLabel?: string;
}

export const NEWS_CATEGORIES: Array<'All' | NewsCategory> = [
  'All',
  'Hardware & Chips',
  'AI & Hardware',
  'AI & Models',
  'Robotics & IoT',
  'Web & DevTools',
  'Engineering',
];

export function normalizeNewsCategory(rawCategory: string | undefined | null): NewsCategory {
  const cleaned = (rawCategory ?? '').trim().toLowerCase();
  if (!cleaned) return 'Hardware & Chips';
  const match = NEWS_CATEGORIES.find(
    (cat) => cat !== 'All' && cat.toLowerCase() === cleaned,
  );
  if (match && match !== 'All') return match;
  if (cleaned.includes('ai') && cleaned.includes('hardware')) return 'AI & Hardware';
  if (cleaned.includes('ai')) return 'AI & Models';
  if (cleaned.includes('robot') || cleaned.includes('iot')) return 'Robotics & IoT';
  if (cleaned.includes('web') || cleaned.includes('dev')) return 'Web & DevTools';
  if (cleaned.includes('engineer')) return 'Engineering';
  return 'Hardware & Chips';
}

export function matchesNewsCategory(
  articleCategory: string | undefined | null,
  selectedCategory: string,
): boolean {
  const target = selectedCategory.trim().toLowerCase();
  if (!target || target === 'all') return true;
  const normalizedArticle = (articleCategory ?? '').trim().toLowerCase();
  return normalizedArticle === target || normalizeNewsCategory(articleCategory).toLowerCase() === target;
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'news-1',
    slug: 'risc-v-dual-core-mcu-adoption-student-robotics',
    category: 'Robotics & IoT',
    title: 'RISC-V & Dual-Core Microcontroller Adoption Surges in Student Robotics Builds',
    summary:
      'Open-ISA microcontrollers and dual-core ESP32-S3 boards are rapidly replacing legacy 8-bit controllers in university rover and telemetry projects.',
    brief:
      'Across collegiate robotics competitions and open-source hardware repositories, builders are increasingly standardizing on RISC-V cores and dual-core Wi-Fi/BLE microcontrollers like the ESP32-S3. By separating real-time motor PID loops onto one core while dedicating the second core to wireless telemetry and sensor fusion, teams eliminate timing jitter without adding a separate companion processor. Lower unit costs and native USB-C debugging have also reduced bring-up time for first-year student teams.',
    keyTakeaways: [
      'Dual-core MCUs isolate deterministic PWM/encoder interrupts from Wi-Fi/MQTT networking tasks.',
      'Native USB-JTAG eliminates external FTDI programmers on custom student PCBs.',
      'PlatformIO and Arduino Core 3.x provide drop-in compatibility for existing sensor libraries.',
    ],
    sourceName: 'Embedded Systems Weekly',
    publishedAt: '2026-12-08',
    readTime: '2 min brief',
    tags: ['ESP32', 'RISC-V', 'Robotics', 'C++'],
    coverImage: 'https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=1200&q=80',
    featuredBanner: true,
    bannerLabel: 'Featured Brief',
  },
  {
    id: 'news-2',
    slug: 'open-weight-edge-vision-models-under-4w',
    category: 'AI & Models',
    title: 'Open-Weight Edge Vision Models Now Run Real-Time Object Detection Under 4W',
    summary:
      'Quantized INT8 vision transformers and lightweight YOLO architectures achieve 30+ FPS inference on compact single-board computers.',
    brief:
      'Recent advances in post-training INT8 quantization and ONNX Runtime graph optimization allow compact edge vision models to deliver 30+ FPS object detection inside a 4-watt thermal envelope. Hardware makers are deploying these models directly on Raspberry Pi 5 and NPU-equipped modules for automated PCB solder inspection, smart sorting conveyors, and offline security cameras. Running inference locally eliminates cloud latency and keeps sensitive camera feeds completely private.',
    keyTakeaways: [
      'INT8 quantization cuts memory bandwidth by up to 70% with less than 1.5% mAP drop.',
      'ONNX Runtime and NCNN run cleanly without heavy GPU drivers on ARM64 SBCs.',
      'Ideal for offline inspection rigs, classroom robotics, and battery-powered field sensors.',
    ],
    sourceName: 'Edge AI Digest',
    publishedAt: '2026-12-07',
    readTime: '2 min brief',
    tags: ['PyTorch', 'Python', 'FastAPI', 'AI'],
    coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    featuredBanner: true,
    bannerLabel: 'Breaking',
  },
  {
    id: 'news-3',
    slug: 'wasm-circuit-simulators-browser-debugging',
    category: 'Web & DevTools',
    title: 'WebAssembly Circuit Simulators Bring Zero-Install SPICE & Logic Debugging to Browsers',
    summary:
      'Browser-native WASM emulators let hardware engineers test microcontroller firmware and wiring diagrams before ordering PCBs.',
    brief:
      'WebAssembly has transformed browser-based hardware tooling by compiling full AVR, Xtensa, and RISC-V instruction-set emulators alongside SPICE analog solvers at near-native speed. Platforms like Wokwi, Tinkercad Circuits, and CircuitVerse allow students and engineers to share interactive, clickable simulations directly inside project documentation. Catching pin conflicts, I2C pull-up omissions, and brownout logic bugs in software saves weeks of PCB re-spin delays.',
    keyTakeaways: [
      'Shareable embed URLs let reviewers run firmware and toggle virtual switches without local toolchains.',
      'Logic analyzer traces can be inspected directly in the browser for I2C, SPI, and UART.',
      'Pairs naturally with interactive BOMs and pinout tables for reproducible hardware docs.',
    ],
    sourceName: 'NetlistLab Editorial',
    publishedAt: '2026-12-06',
    readTime: '2 min brief',
    tags: ['Wokwi', 'Arduino', 'TypeScript', 'Next.js'],
    coverImage: 'https://thumbs.wokwi.com/projects/482198320689483777/thumbnail.jpg',
    featuredBanner: true,
    bannerLabel: 'Featured Brief',
  },
  {
    id: 'news-4',
    slug: 'gan-power-stages-shrink-benchtop-supplies',
    category: 'Hardware & Chips',
    title: 'Next-Gen GaN Power Stages Shrink Benchtop Lab Supplies by 40%',
    summary:
      'Higher switching frequencies from Gallium Nitride FETs enable palm-sized USB-C PD programmable bench power modules.',
    brief:
      'Gallium Nitride (GaN) half-bridge power stages are moving out of laptop bricks and into open-hardware programmable benchtop power supplies. Switching above 1 MHz allows designers to shrink bulky inductors and output capacitors by over 40% while maintaining sub-15mV ripple under transient loads. Combined with USB-C Power Delivery 3.1 controllers, makers can now carry a 140W current-limited lab supply in a pocket-sized aluminum enclosure.',
    keyTakeaways: [
      'Higher switching frequency drastically reduces magnetic component footprint on 4-layer PCBs.',
      'USB-C PD 3.1 EPR supports programmable rails up to 28V and 48V for motor drivers.',
      'Integrated digital current sensing over I2C enables real-time power profiling in firmware.',
    ],
    sourceName: 'Power Electronics Journal',
    publishedAt: '2026-12-05',
    readTime: '3 min brief',
    tags: ['KiCad', 'ESP32', 'Hardware'],
    coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    featuredBanner: true,
    bannerLabel: 'Featured Brief',
  },
  {
    id: 'news-5',
    slug: 'local-first-ai-coding-agents-workspace-audits',
    category: 'AI & Models',
    title: 'Local-First AI Coding Agents Shift Toward Human-in-the-Loop Workspace Audits',
    summary:
      'Engineering teams are pairing AI code generation with strict schema validation, diff audits, and transparent architecture notes.',
    brief:
      'As AI-assisted web and full-stack development matures, senior engineers are moving away from blind one-shot generation toward structured workspace audits and explicit architecture reviews. Teams increasingly document which modules were AI-scaffolded versus human-architected, pairing generated UI with strict Zod schema validation and automated lint/build gates. This hybrid workflow ships prototypes faster without sacrificing security or maintainability.',
    keyTakeaways: [
      'Explicitly separating AI scaffolding from human architecture improves portfolio credibility.',
      'Strict URL and input validation prevents XSS and injection regressions in generated forms.',
      'Automated typecheck + production build gates catch integration issues before deployment.',
    ],
    sourceName: 'DevTools Chronicle',
    publishedAt: '2026-12-04',
    readTime: '2 min brief',
    tags: ['React', 'TypeScript', 'Next.js', 'AI'],
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'news-6',
    slug: 'open-source-lidar-ros2-slam-rovers',
    category: 'Robotics & IoT',
    title: 'Open-Source LiDAR & ROS2 SLAM Stacks Lower Entry Cost for Autonomous Rovers',
    summary:
      'Sub-₹5,000 2D laser scanners paired with ROS2 Humble Nav2 let hobbyists build indoor mapping robots in a weekend.',
    brief:
      'Autonomous indoor navigation used to require expensive industrial rangefinders and custom C++ localization pipelines. Today, affordable 360-degree 2D LiDAR pucks paired with off-the-shelf ROS2 Humble Slam Toolbox and Nav2 packages let builders generate accurate occupancy-grid floorplans out of the box. Combined with aluminum extrusion frames and Hall-encoder DC motors, open-source SLAM rovers have become a staple capstone project.',
    keyTakeaways: [
      'ROS2 Nav2 + Slam Toolbox runs reliably on Raspberry Pi 4/5 without external GPUs.',
      'Quadrature wheel encoders paired with IMU odometry prevent map drift on turns.',
      'Complete open-source BOMs keep total rover build costs accessible for student labs.',
    ],
    sourceName: 'Robotics Open Review',
    publishedAt: '2026-12-02',
    readTime: '2 min brief',
    tags: ['ROS2', 'Python', 'C++', 'LiDAR'],
    coverImage: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
  },
];
