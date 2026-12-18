-- =============================================================================
-- Migration 019: Add is_demo flag to projects & news for Demo vs Real cleanup
-- =============================================================================

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

ALTER TABLE public.news
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_projects_is_demo
  ON public.projects (is_demo);

CREATE INDEX IF NOT EXISTS idx_news_is_demo
  ON public.news (is_demo);

-- Backfill known seeded/curated demo project slugs (leave real user submissions as false)
UPDATE public.projects
SET is_demo = true
WHERE slug IN (
  'wokwi-arduino-oled-oscilloscope',
  'esp32-s3-voice-home-automation-hub',
  'stm32-foc-brushless-motor-driver',
  'usb-c-pd-gan-bench-power-supply',
  'tinkercad-4bit-alu-7seg-decoder',
  'circuitverse-8bit-pipelined-cpu',
  'study-tracker-pro-encrypted-exam-analytics',
  'rpi5-local-llm-voice-assistant',
  'realtime-mqtt-iot-telemetry-dashboard',
  'browser-wasm-logic-gate-simulator',
  'yolo-edge-vision-smd-component-sorter',
  'lorawan-multi-hop-mesh-air-quality-monitor',
  'esp32-solar-weather-station',
  'devflow-open-issue-triage-app',
  'pcb-defect-vision-inspector',
  'ros2-lidar-mapping-rover',
  'envguard-secret-scanner-cli',
  'smart-home-esp32-energy-node'
);

-- Backfill known seeded/curated demo news slugs
UPDATE public.news
SET is_demo = true
WHERE slug IN (
  'risc-v-dual-core-mcu-adoption-student-robotics',
  'open-weight-edge-vision-models-under-4w',
  'wasm-circuit-simulators-browser-debugging',
  'gan-power-stages-shrink-benchtop-supplies',
  'local-first-ai-coding-agents-workspace-audits',
  'open-source-lidar-ros2-slam-rovers'
);
