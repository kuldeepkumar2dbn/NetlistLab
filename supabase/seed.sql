-- seed.sql
-- Initial categories, technologies, and configurable project types/fields for the Universal Project Engine

INSERT INTO public.categories (slug, name, description, icon_name, display_order) VALUES
  ('engineering', 'Engineering & Hardware', 'Electronics circuits, PCB designs, embedded systems, IoT nodes, and robotics builds.', 'Cpu', 1),
  ('websites-apps', 'Websites & Apps', 'Full-stack web applications, developer tools, SaaS products, and responsive sites.', 'Globe', 2),
  ('ai-projects', 'AI Projects', 'Machine learning models, RAG pipelines, computer vision, and AI-powered utilities.', 'Sparkles', 3),
  ('robotics', 'Robotics', 'Autonomous rovers, robotic arms, ROS2 navigation, and sensor fusion platforms.', 'Bot', 4),
  ('software', 'Software & CLI', 'Desktop utilities, compilers, CLI tools, libraries, and systems programming.', 'Terminal', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.technologies (slug, name, category) VALUES
  ('esp32', 'ESP32', 'Hardware'),
  ('arduino', 'Arduino', 'Hardware'),
  ('stm32', 'STM32', 'Hardware'),
  ('kicad', 'KiCad', 'Hardware'),
  ('cpp', 'C++', 'Languages'),
  ('python', 'Python', 'Languages'),
  ('typescript', 'TypeScript', 'Languages'),
  ('react', 'React', 'Web'),
  ('tailwind-css', 'Tailwind CSS', 'Web'),
  ('postgresql', 'PostgreSQL', 'Database'),
  ('pytorch', 'PyTorch', 'AI/ML'),
  ('fastapi', 'FastAPI', 'Backend'),
  ('ros2', 'ROS2', 'Robotics'),
  ('mqtt', 'MQTT', 'IoT')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.project_types (slug, name, description, icon_name) VALUES
  ('electronics', 'Electronics & Hardware', 'Circuits, schematics, BOMs, and wiring documentation.', 'Cpu'),
  ('website-app', 'Website / Web App', 'Live URLs, screenshots, architecture, and learning outcomes.', 'Globe'),
  ('ai-project', 'AI Project', 'Models, input/output examples, and implementation notes.', 'Sparkles'),
  ('embedded-iot', 'Embedded Systems & IoT', 'Microcontrollers, pinouts, protocols, and firmware.', 'Cpu'),
  ('robotics', 'Robotics', 'Mechanical overview, sensors, actuators, and control loops.', 'Bot'),
  ('software', 'Software & CLI', 'Architecture, installation, and source repository.', 'Terminal')
ON CONFLICT (slug) DO NOTHING;

-- Seed fields for Electronics & Hardware
WITH t AS (SELECT id FROM public.project_types WHERE slug = 'electronics')
INSERT INTO public.project_type_fields (project_type_id, field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
SELECT t.id, v.field_key, v.label, v.field_type, v.is_required, v.validation_rules::jsonb, v.display_section, v.display_order, v.placeholder, v.help_text
FROM t, (VALUES
  ('working_principle', 'Working Principle', 'markdown', true, '{"minLength": 20, "maxLength": 5000}', 'overview', 1, 'Explain how the circuit operates...', 'Describe signal flow, power stages, and core behavior.'),
  ('components_list', 'Components List (BOM)', 'key_value_list', true, '{"maxItems": 100}', 'technical', 2, 'Component | Quantity / Spec', 'List resistors, ICs, sensors, and power parts.'),
  ('wiring_instructions', 'Wiring Instructions', 'markdown', true, '{"minLength": 10, "maxLength": 5000}', 'technical', 3, 'Pin-to-pin connections...', 'Specify exact GPIO/pin connections and pull-ups.'),
  ('circuit_diagram', 'Circuit Diagram / Schematic', 'asset_image', false, '{"allowedMimes": ["image/png", "image/jpeg", "image/webp"], "maxBytes": 5242880}', 'media', 4, NULL, 'Upload a clear PNG, JPEG, or WebP schematic.'),
  ('hardware_requirements', 'Hardware & Tools Required', 'list', false, '{"maxItems": 30}', 'technical', 5, 'Soldering iron, multimeter...', NULL),
  ('demo_video_url', 'Demonstration Video URL', 'url', false, '{}', 'media', 6, 'https://youtube.com/watch?v=...', 'Optional YouTube or Vimeo link.')
) AS v(field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
ON CONFLICT (project_type_id, field_key) DO NOTHING;

-- Seed fields for Website / Web App
WITH t AS (SELECT id FROM public.project_types WHERE slug = 'website-app')
INSERT INTO public.project_type_fields (project_type_id, field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
SELECT t.id, v.field_key, v.label, v.field_type, v.is_required, v.validation_rules::jsonb, v.display_section, v.display_order, v.placeholder, v.help_text
FROM t, (VALUES
  ('main_features', 'Main Features', 'list', true, '{"maxItems": 20}', 'overview', 1, 'Add a key feature...', NULL),
  ('development_explanation', 'Development & Architecture Explanation', 'markdown', true, '{"minLength": 20, "maxLength": 8000}', 'technical', 2, 'Explain your architecture, state management, and API design...', NULL),
  ('desktop_screenshot', 'Desktop Screenshot', 'asset_image', false, '{"allowedMimes": ["image/png", "image/jpeg", "image/webp"], "maxBytes": 5242880}', 'media', 3, NULL, '16:9 desktop preview image.'),
  ('mobile_screenshot', 'Mobile Screenshot', 'asset_image', false, '{"allowedMimes": ["image/png", "image/jpeg", "image/webp"], "maxBytes": 5242880}', 'media', 4, NULL, 'Responsive mobile preview image.'),
  ('challenges_faced', 'Challenges Faced', 'markdown', false, '{"maxLength": 4000}', 'outcomes', 5, 'Describe technical bottlenecks and how you solved them...', NULL),
  ('learning_outcomes', 'Learning Outcomes', 'markdown', false, '{"maxLength": 4000}', 'outcomes', 6, 'What did you learn building this?', NULL),
  ('ai_tools_used', 'AI Tools Used During Development', 'boolean', false, '{}', 'technical', 7, NULL, 'Optional disclosure of AI-assisted coding tools.')
) AS v(field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
ON CONFLICT (project_type_id, field_key) DO NOTHING;

-- Seed fields for AI Project
WITH t AS (SELECT id FROM public.project_types WHERE slug = 'ai-project')
INSERT INTO public.project_type_fields (project_type_id, field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
SELECT t.id, v.field_key, v.label, v.field_type, v.is_required, v.validation_rules::jsonb, v.display_section, v.display_order, v.placeholder, v.help_text
FROM t, (VALUES
  ('ai_models_used', 'AI Models & Frameworks Used', 'list', true, '{"maxItems": 20}', 'technical', 1, 'e.g., PyTorch, Gemini API, YOLOv8...', NULL),
  ('input_output_examples', 'Input & Output Examples', 'markdown', true, '{"minLength": 15, "maxLength": 5000}', 'overview', 2, 'Show sample inputs and model outputs...', NULL),
  ('main_features', 'Main Features', 'list', true, '{"maxItems": 20}', 'overview', 3, 'Key capability...', NULL),
  ('implementation_details', 'Implementation Details', 'markdown', true, '{"minLength": 20, "maxLength": 8000}', 'technical', 4, 'Explain training/fine-tuning, prompts, or inference pipeline...', NULL)
) AS v(field_key, label, field_type, is_required, validation_rules, display_section, display_order, placeholder, help_text)
ON CONFLICT (project_type_id, field_key) DO NOTHING;
