import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isValidHttpUrl, safeHttpUrlSchema } from '../src/lib/validation.ts';
import { parseEmbedUrl } from '../src/lib/embed-parser.ts';
import {
  buildDynamicZodSchema,
  universalMetadataSchema,
  validateEngineBlocks,
} from '../src/features/engine/schemaBuilder.ts';
import {
  calculateProjectQualityScore,
  CATEGORY_ENGINE_SCHEMAS,
} from '../src/config/project-engine.ts';
import type { ProjectTypeField } from '../src/lib/types.ts';

describe('URL Safety Validation (SEC-07)', () => {
  it('accepts valid http and https URLs', () => {
    assert.equal(isValidHttpUrl('https://example.com/demo'), true);
    assert.equal(isValidHttpUrl('http://localhost:5173/test'), true);
    assert.equal(safeHttpUrlSchema.safeParse('https://github.com/org/repo').success, true);
  });

  it('rejects dangerous URL schemes', () => {
    const dangerous = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'not-a-url',
      '',
    ];
    for (const url of dangerous) {
      assert.equal(isValidHttpUrl(url), false, `Expected rejection for: ${url}`);
      assert.equal(safeHttpUrlSchema.safeParse(url).success, false);
    }
  });

  it('rejects oversized URLs (>2048 chars)', () => {
    const longUrl = 'https://example.com/' + 'a'.repeat(2050);
    assert.equal(isValidHttpUrl(longUrl), false);
  });
});

describe('Universal Project Engine Dynamic Schema Validation', () => {
  const sampleFields: ProjectTypeField[] = [
    {
      id: '1',
      project_type_id: 'type-1',
      field_key: 'working_principle',
      label: 'Working Principle',
      field_type: 'markdown',
      is_required: true,
      validation_rules: { minLength: 10, maxLength: 500 },
      display_section: 'overview',
      display_order: 1,
      placeholder: null,
      help_text: null,
      is_filterable: false,
    },
    {
      id: '2',
      project_type_id: 'type-1',
      field_key: 'demo_video_url',
      label: 'Demo Video URL',
      field_type: 'url',
      is_required: false,
      validation_rules: {},
      display_section: 'media',
      display_order: 2,
      placeholder: null,
      help_text: null,
      is_filterable: false,
    },
  ];

  const schema = buildDynamicZodSchema(sampleFields);

  it('rejects missing required fields and unsafe dynamic URLs', () => {
    const res = schema.safeParse({
      working_principle: 'short',
      demo_video_url: 'javascript:alert(1)',
    });
    assert.equal(res.success, false);
  });

  it('accepts valid dynamic field values', () => {
    const res = schema.safeParse({
      working_principle: 'This circuit samples temperature every 5 minutes using I2C.',
      demo_video_url: 'https://youtube.com/watch?v=dQw4w9WgXcQ',
    });
    assert.equal(res.success, true);
  });
});

describe('Centralized 6-Block Project Engine & Quality Score', () => {
  it('rejects unsafe javascript: URLs inside embed_viewer and BOM links', () => {
    const mcuSchema = CATEGORY_ENGINE_SCHEMAS['arduino-rpi-mcu']!;
    const errors = validateEngineBlocks(mcuSchema.blocks, {
      hardware_specs: [{ key: 'Board / Controller', value: 'ESP32-S3' }],
      bom_table: [{ name: 'ESP32', qty: '1', specs: 'S3', price: '450', link: 'javascript:alert(1)' }],
      simulator_embed: { mode: 'simulator', url: 'javascript:alert(2)' },
    });
    assert.ok(errors.bom_table);
    assert.ok(errors.simulator_embed);
  });

  it('validates universal metadata and computes quality score accurately', () => {
    const meta = universalMetadataSchema.safeParse({
      difficulty: 'intermediate',
      estimatedBuildTime: '10 hours',
      estimatedBudget: 'Under ₹1,000',
      isOpenSource: true,
      lookingForCollaborators: true,
      openRolesNeeded: ['PCB Layout'],
      feedbackFocus: 'Circuit/Wiring Check',
      coBuilders: [{ name: 'Maya', role: 'Firmware' }],
      remixedFrom: 'esp32-solar-weather-station',
    });
    assert.equal(meta.success, true);

    const score = calculateProjectQualityScore({
      hasCoverImage: true,
      hasLiveDemoOrVideo: true,
      hasBomOrTechStack: true,
      hasDocsOrTroubleshooting: false,
      hasSourceLink: true,
    });
    assert.equal(score.total, 80);
  });
});

describe('Smart Simulator & Live Embed URL Parser', () => {
  it('parses Wokwi, Tinkercad, CircuitVerse, and Vercel URLs safely', () => {
    const wokwi = parseEmbedUrl('https://wokwi.com/projects/322577683855704658');
    assert.equal(wokwi?.provider, 'wokwi');
    assert.equal(wokwi?.embedUrl, 'https://wokwi.com/projects/322577683855704658');
    assert.equal(
      wokwi?.thumbnailUrl,
      'https://thumbs.wokwi.com/projects/322577683855704658/thumbnail.jpg',
    );
    assert.equal(wokwi?.isEmbeddable, true);

    const tinkercad = parseEmbedUrl('https://www.tinkercad.com/things/abc123XYZ-demo-circuit');
    assert.equal(tinkercad?.provider, 'tinkercad');
    assert.equal(tinkercad?.embedUrl, 'https://www.tinkercad.com/embed/abc123XYZ-demo-circuit');
    assert.equal(tinkercad?.isEmbeddable, true);

    const cv = parseEmbedUrl('https://circuitverse.org/simulator/embed/98765');
    assert.equal(cv?.provider, 'circuitverse');
    assert.equal(cv?.isEmbeddable, true);

    const vercel = parseEmbedUrl('https://study-tracker-pro.vercel.app');
    assert.equal(vercel?.provider, 'web_demo');
    assert.equal(vercel?.isEmbeddable, true);
  });

  it('rejects raw iframe HTML strings and non-HTTPS schemes', () => {
    assert.equal(parseEmbedUrl('<iframe src="https://wokwi.com/projects/123"></iframe>'), null);
    assert.equal(parseEmbedUrl('javascript:alert(1)'), null);
    assert.equal(parseEmbedUrl('http://wokwi.com/projects/123'), null);
  });

  it('marks unknown https domains as non-embeddable external links', () => {
    const ext = parseEmbedUrl('https://example.org/project-demo');
    assert.equal(ext?.provider, 'external');
    assert.equal(ext?.isEmbeddable, false);
    assert.equal(ext?.embedUrl, null);
  });
});
