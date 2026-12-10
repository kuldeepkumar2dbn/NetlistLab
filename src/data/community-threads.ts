export type CommunityEcosystem =
  | 'Arduino'
  | 'STM32'
  | 'ESP32 & IoT'
  | 'PCB & Circuit Design'
  | 'Robotics & AI';

export const COMMUNITY_ECOSYSTEMS: CommunityEcosystem[] = [
  'Arduino',
  'STM32',
  'ESP32 & IoT',
  'PCB & Circuit Design',
  'Robotics & AI',
];

export interface CommunityReply {
  id: string;
  threadId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string;
  body: string;
  simulationUrl?: string;
  isAccepted: boolean;
  upvotes: number;
  createdAt: string;
}

export interface CommunityThread {
  id: string;
  slug: string;
  ecosystem: CommunityEcosystem;
  title: string;
  body: string;
  tags: string[];
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string;
  simulationUrl?: string;
  schematicImageUrl?: string;
  linkedProjectSlug?: string;
  linkedProjectTitle?: string;
  isSolved: boolean;
  acceptedReplyId?: string;
  upvotes: number;
  replyCount: number;
  createdAt: string;
  replies: CommunityReply[];
}

export const SEEDED_COMMUNITY_THREADS: CommunityThread[] = [
  {
    id: 'comm-1',
    slug: 'esp32-s3-brownout-detector-on-relay-switching',
    ecosystem: 'ESP32 & IoT',
    title: 'ESP32-S3 triggers brownout reset whenever 4-channel 5V relay switches inductive AC load',
    body: `I am building a smart home controller using an **ESP32-S3-N16R8** driving a 4-channel opto-isolated 5V relay board. Everything works fine on USB power with no load, but as soon as the relay switches a 230V AC fan, the ESP32 resets with \`Brownout detector was triggered\`.

\`\`\`cpp
// GPIO setup for relay outputs
const int RELAY_PINS[4] = {4, 5, 6, 7};
void setup() {
  for (int pin : RELAY_PINS) {
    pinMode(pin, OUTPUT);
    digitalWrite(pin, HIGH); // Active-LOW relay module
  }
}
\`\`\`

I have a 100uF electrolytic cap across 5V and GND, and the jumper on JD-VCC is still connected. Do I need a separate 5V supply + RC snubber across the relay contacts?`,
    tags: ['ESP32-S3', 'Relay', 'EMI', 'Power Supply'],
    authorName: 'Aarav Sharma',
    authorUsername: 'aarav_iot',
    simulationUrl: 'https://wokwi.com/projects/482198320689483777',
    linkedProjectSlug: 'esp32-s3-voice-home-automation-hub',
    linkedProjectTitle: 'Offline/Online ESP32-S3 Voice Home Automation Hub',
    isSolved: true,
    acceptedReplyId: 'reply-101',
    upvotes: 34,
    replyCount: 2,
    createdAt: '2026-12-09T14:20:00Z',
    replies: [
      {
        id: 'reply-101',
        threadId: 'comm-1',
        authorName: 'Priya Nair',
        authorUsername: 'priya_pcb',
        body: `Two things are happening here:

1. **JD-VCC jumper is still installed**: Without removing the \`JD-VCC <-> VCC\` jumper and feeding relay coils from a separate 5V rail (no shared ground if you want full opto-isolation), the coil flyback + inductive arc couples directly into the ESP32's 3.3V LDO.
2. **Add an RC snubber + MOV** across the relay \`COM\` and \`NO\` terminals for the AC fan motor: \`100 Ohm 1W + 0.1uF X2 275VAC\`.

Also add a \`10uF\` + \`100nF\` ceramic right at the ESP32 \`3V3\` pin.`,
        isAccepted: true,
        upvotes: 28,
        createdAt: '2026-12-09T15:05:00Z',
      },
      {
        id: 'reply-102',
        threadId: 'comm-1',
        authorName: 'Rohan Kulkarni',
        authorUsername: 'rohan_embedded',
        body: `Confirmed this exact fix on a water pump controller last month. Removing the JD-VCC jumper and adding an X2 RC snubber eliminated 100% of resets.`,
        isAccepted: false,
        upvotes: 9,
        createdAt: '2026-12-09T16:12:00Z',
      },
    ],
  },
  {
    id: 'comm-2',
    slug: 'stm32f4-dma-adc-circular-buffer-half-transfer-jitter',
    ecosystem: 'STM32',
    title: 'STM32F401 DMA ADC circular buffer missing samples on Half-Transfer callback',
    body: `Sampling 3 channels at 100kHz using TIM2 TRGO -> ADC1 -> DMA2 Stream 0 in circular mode on an STM32F401CCU6 Black Pill. Half-transfer and full-transfer callbacks fire, but the RMS calculation spikes every ~40ms.

\`\`\`c
void HAL_ADC_ConvHalfCpltCallback(ADC_HandleTypeDef* hadc) {
  process_window(&adc_buf[0], BUF_LEN / 2);
}

void HAL_ADC_ConvCpltCallback(ADC_HandleTypeDef* hadc) {
  process_window(&adc_buf[BUF_LEN / 2], BUF_LEN / 2);
}
\`\`\`

Could \`process_window()\` inside the ISR be taking longer than half the DMA fill period, or is it a cache/alignment issue?`,
    tags: ['STM32F4', 'DMA', 'ADC', 'HAL'],
    authorName: 'Vikram Menon',
    authorUsername: 'vikram_stm32',
    isSolved: true,
    acceptedReplyId: 'reply-201',
    upvotes: 27,
    replyCount: 2,
    createdAt: '2026-12-08T18:45:00Z',
    replies: [
      {
        id: 'reply-201',
        threadId: 'comm-2',
        authorName: 'Ananya Verma',
        authorUsername: 'ananya_foc',
        body: `Never run heavy floating-point RMS math inside \`HAL_ADC_ConvHalfCpltCallback\`. Set a volatile ping-pong flag (\`buf_ready = 1\` or \`2\`) in the ISR and process in the main loop (or notify a FreeRTOS task with \`vTaskNotifyGiveFromISR\`). Also make sure \`adc_buf\` is \`uint16_t\` aligned and declared \`volatile\` or copied out before the next half-buffer overwrites it.`,
        isAccepted: true,
        upvotes: 22,
        createdAt: '2026-12-08T19:30:00Z',
      },
      {
        id: 'reply-202',
        threadId: 'comm-2',
        authorName: 'Vikram Menon',
        authorUsername: 'vikram_stm32',
        body: `Moving the RMS loop out of the ISR and toggling a debug GPIO confirmed the ISR was overrunning during \`sqrtf()\`. Fixed!`,
        isAccepted: false,
        upvotes: 7,
        createdAt: '2026-12-08T20:10:00Z',
      },
    ],
  },
  {
    id: 'comm-3',
    slug: 'arduino-nano-i2c-oled-and-mpu6050-bus-lockup',
    ecosystem: 'Arduino',
    title: 'Arduino Nano I2C bus freezes when reading MPU6050 + SSD1306 OLED at 400kHz',
    body: `My self-balancing bot freezes after 20–30 seconds when updating an SSD1306 128x64 OLED while polling the MPU6050 at 200Hz over \`Wire.setClock(400000)\`.

\`\`\`cpp
Wire.begin();
Wire.setClock(400000);
Wire.setWireTimeout(3000, true); // Tried adding timeout
\`\`\`

Pull-ups are the onboard 4.7k resistors on both breakout boards (so ~2.35k parallel). Should I drop to 100kHz or desolder one set of pull-ups?`,
    tags: ['Arduino', 'I2C', 'MPU6050', 'SSD1306'],
    authorName: 'Kabir Joshi',
    authorUsername: 'kabir_builds',
    schematicImageUrl: 'https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=1200&q=80',
    isSolved: false,
    upvotes: 19,
    replyCount: 1,
    createdAt: '2026-12-10T06:15:00Z',
    replies: [
      {
        id: 'reply-301',
        threadId: 'comm-3',
        authorName: 'Dev Patel',
        authorUsername: 'dev_robotics',
        body: `Also check if you are mixing 5V Arduino Nano I2C levels with a 3.3V-only SSD1306 or MPU6050 module without a BSS138 level shifter. Even with \`Wire.setWireTimeout\`, SSD1306 full-frame transfers (~1KB) at 400kHz block the PID loop for ~25ms—update the OLED only every 100ms in a non-blocking \`millis()\` slice.`,
        isAccepted: false,
        upvotes: 11,
        createdAt: '2026-12-10T07:02:00Z',
      },
    ],
  },
  {
    id: 'comm-4',
    slug: 'usb-c-pd-sink-5v-20v-kicad-layout-cc-resistors',
    ecosystem: 'PCB & Circuit Design',
    title: 'KiCad 4-layer USB-C PD sink layout: CH224K CC1/CC2 trace routing & thermal via placement',
    body: `Reviewing my first 4-layer KiCad PCB for a 100W USB-C PD bench power supply using a **CH224K** PD sink controller + **TPS54560** buck stage.

- Stackup: \`F.Cu (Signal/Power)\` / \`In1.Cu (Solid GND)\` / \`In2.Cu (PWR)\` / \`B.Cu (Signal)\`
- Question 1: Do \`CC1\` and \`CC2\` need impedance control, or just short matched traces with 5.1k pulldowns?
- Question 2: Should the buck inductor sit on a solid copper pour or have a GND plane cutout on \`In1.Cu\` directly underneath to reduce eddy-current loss?`,
    tags: ['KiCad', 'USB-C PD', '4-Layer PCB', 'Buck Converter'],
    authorName: 'Priya Nair',
    authorUsername: 'priya_pcb',
    schematicImageUrl: 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=1200&q=80',
    linkedProjectSlug: 'usb-c-pd-programmable-bench-power-supply',
    linkedProjectTitle: 'USB-C PD 100W Programmable Bench Power Supply',
    isSolved: true,
    acceptedReplyId: 'reply-401',
    upvotes: 41,
    replyCount: 1,
    createdAt: '2026-12-07T11:30:00Z',
    replies: [
      {
        id: 'reply-401',
        threadId: 'comm-4',
        authorName: 'Siddharth Rao',
        authorUsername: 'sid_hardware',
        body: `For USB-C PD \`CC1/CC2\`, you don't need 90-ohm differential impedance matching (that's for D+/D- and SuperSpeed). Keep them short (<25mm) and away from the buck \`SW\` node. Note that **CH224K** has internal CC negotiation resistors, so double-check the datasheet before adding external 5.1k resistors!

For the buck inductor: keep \`In1.Cu\` **solid GND** underneath—shielded inductors benefit from the eddy-current image plane to contain EMI, and only keep \`F.Cu\` copper out from under the inductor body to avoid parasitic capacitance on \`SW\`.`,
        isAccepted: true,
        upvotes: 35,
        createdAt: '2026-12-07T12:15:00Z',
      },
    ],
  },
  {
    id: 'comm-5',
    slug: 'ros2-humble-rplidar-a1-slam-toolbox-odom-drift',
    ecosystem: 'Robotics & AI',
    title: 'ROS2 Humble + RPLiDAR A1 map tearing during fast turns in slam_toolbox',
    body: `Running \`slam_toolbox\` (online_async) on a Raspberry Pi 5 with an RPLiDAR A1M8 and wheel encoders. Straight corridors map cleanly, but rotating in place at >0.8 rad/s causes double walls in RViz2.

\`\`\`yaml
slam_toolbox:
  ros__parameters:
    odom_frame: odom
    base_frame: base_footprint
    scan_topic: /scan
    minimum_travel_heading: 0.2
    scan_buffer_size: 10
\`\`\`

Is this a wheel-odometrycovariance issue or an \`imu_tools\` Madgwick fusion sync offset?`,
    tags: ['ROS2', 'SLAM', 'LiDAR', 'Raspberry Pi 5'],
    authorName: 'Dev Patel',
    authorUsername: 'dev_robotics',
    linkedProjectSlug: 'autonomous-lidar-slam-rover-ros2',
    linkedProjectTitle: 'Autonomous LiDAR Obstacle-Avoidance Rover on Raspberry Pi 5',
    isSolved: false,
    upvotes: 23,
    replyCount: 0,
    createdAt: '2026-12-10T08:40:00Z',
    replies: [],
  },
  {
    id: 'comm-6',
    slug: 'esp32-deep-sleep-current-still-1-8ma-on-devkit',
    ecosystem: 'ESP32 & IoT',
    title: 'ESP32-WROOM-32 deep sleep drawing 1.8mA instead of ~15uA — culprit checklist?',
    body: `Measured my soil moisture node in \`esp_deep_sleep_start()\` with a multimeter in series on the 3.3V battery input, and it sits at **1.82mA** instead of microamps.

\`\`\`cpp
esp_sleep_enable_timer_wakeup(30 * 60 * 1000000ULL);
esp_deep_sleep_start();
\`\`\`

I am using a standard DevKitC clone with an AMS1117-3.3 and CP2102 onboard. Even bypassing the AMS1117 and feeding 3.3V directly to the 3V3 pin still draws ~1.4mA.`,
    tags: ['ESP32', 'Low Power', 'Deep Sleep', 'Battery'],
    authorName: 'Neha Gupta',
    authorUsername: 'neha_sensors',
    isSolved: true,
    acceptedReplyId: 'reply-601',
    upvotes: 31,
    replyCount: 1,
    createdAt: '2026-12-06T09:10:00Z',
    replies: [
      {
        id: 'reply-601',
        threadId: 'comm-6',
        authorName: 'Aarav Sharma',
        authorUsername: 'aarav_iot',
        body: `On DevKitC clones, feeding 3.3V directly to the \`3V3\` pin **back-powers the CP2102 USB-UART chip** and the power LED through the AMS1117 body diode! Also check if any GPIO connected to your sensor pull-ups is left floating or driving current during sleep—call \`gpio_deep_sleep_hold_dis()\` or switch to a bare module / FireBeetle / custom board with an MCP1700 LDO.`,
        isAccepted: true,
        upvotes: 25,
        createdAt: '2026-12-06T10:05:00Z',
      },
    ],
  },
  {
    id: 'comm-7',
    slug: 'stm32-can-bus-fd-termination-and-hal-filter-bank',
    ecosystem: 'STM32',
    title: 'STM32G431 FDCAN receives 0 frames until loopback mode is disabled + filter bank config',
    body: `Trying to talk between two STM32G431 boards over TJA1051T/3 CAN transceivers at 500kbps. \`HAL_FDCAN_AddMessageToTxFifoQ\` returns \`HAL_OK\`, and I see clean differential signals on the scope, but the receiver's \`RxFifo0\` never triggers.

\`\`\`c
sFilterConfig.IdType = FDCAN_STANDARD_ID;
sFilterConfig.FilterIndex = 0;
sFilterConfig.FilterType = FDCAN_FILTER_MASK;
sFilterConfig.FilterConfig = FDCAN_FILTER_TO_RXFIFO0;
sFilterConfig.FilterID1 = 0x000;
sFilterConfig.FilterID2 = 0x000;
\`\`\`

Both ends have 120-ohm termination resistors. What am I missing in CubeMX FDCAN setup?`,
    tags: ['STM32G4', 'FDCAN', 'CAN Bus', 'CubeMX'],
    authorName: 'Ananya Verma',
    authorUsername: 'ananya_foc',
    isSolved: false,
    upvotes: 14,
    replyCount: 0,
    createdAt: '2026-12-10T04:15:00Z',
    replies: [],
  },
  {
    id: 'comm-8',
    slug: 'arduino-uno-r4-wifi-pwm-timer-conflict-servo-motor',
    ecosystem: 'Arduino',
    title: 'Arduino Uno / Nano PWM pin 9 & 10 stop working as soon as Servo.h is attached',
    body: `Using \`Servo.h\` on pin 3 for a pan-tilt bracket, and \`analogWrite(9, speed)\` for a DC motor via L298N. As soon as \`myServo.attach(3)\` runs, pin 9 stays stuck at 0V.

Is there a lightweight alternative to \`Servo.h\` that doesn't hijack Timer1 on ATmega328P?`,
    tags: ['Arduino Uno', 'Timer1', 'PWM', 'Servo'],
    authorName: 'Rohan Kulkarni',
    authorUsername: 'rohan_embedded',
    isSolved: true,
    acceptedReplyId: 'reply-801',
    upvotes: 18,
    replyCount: 1,
    createdAt: '2026-12-05T15:00:00Z',
    replies: [
      {
        id: 'reply-801',
        threadId: 'comm-8',
        authorName: 'Kabir Joshi',
        authorUsername: 'kabir_builds',
        body: `On ATmega328P, \`Servo.h\` takes over **Timer1** (which controls hardware PWM on pins **9 and 10**). Quickest fix: move your DC motor PWM to **pin 5 or 6** (Timer0) or **pin 3 or 11** (Timer2), OR use the \`ServoTimer2\` library so Timer1 stays free for pins 9 & 10.`,
        isAccepted: true,
        upvotes: 16,
        createdAt: '2026-12-05T15:40:00Z',
      },
    ],
  },
];
