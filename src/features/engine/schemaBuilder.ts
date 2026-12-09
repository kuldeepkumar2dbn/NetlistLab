import { z } from 'zod';
import type { EngineBlockConfig } from '../../config/project-engine.ts';
import type { BomItem, ProjectTypeField } from '../../lib/types.ts';
import { isValidHttpUrl } from '../../lib/validation.ts';

export function sanitizeBomRows(rows: BomItem[]): BomItem[] {
  return rows
    .filter(
      (r) =>
        r.name.trim().length > 0 ||
        (r.specs ?? '').trim().length > 0 ||
        (r.price ?? '').trim().length > 0 ||
        (r.link ?? '').trim().length > 0,
    )
    .map((r) => ({
      name: r.name.trim(),
      specs: (r.specs ?? '').trim(),
      qty: (r.qty ?? '1').trim() || '1',
      price: (r.price ?? '').trim(),
      link: (r.link ?? '').trim(),
    }));
}

export type DynamicFieldValue =
  | string
  | number
  | boolean
  | string[]
  | Array<{ key: string; value: string }>;

export type DynamicValuesMap = Record<string, DynamicFieldValue>;

export function getDefaultValueForField(field: ProjectTypeField): DynamicFieldValue {
  switch (field.field_type) {
    case 'boolean':
      return false;
    case 'number':
      return 0;
    case 'list':
    case 'multi_select':
      return [];
    case 'key_value_list':
      return [];
    default:
      return '';
  }
}

export function buildDynamicZodSchema(fields: ProjectTypeField[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    const rules = field.validation_rules ?? {};
    let schema: z.ZodTypeAny;

    switch (field.field_type) {
      case 'boolean': {
        schema = z.boolean();
        break;
      }
      case 'number': {
        let num = z.number({ message: `${field.label} must be a number.` });
        if (typeof rules.min === 'number') num = num.min(rules.min);
        if (typeof rules.max === 'number') num = num.max(rules.max);
        schema = field.is_required ? num : num.optional();
        break;
      }
      case 'url': {
        const urlSchema = z
          .string()
          .trim()
          .refine(
            (val) => (val === '' && !field.is_required) || isValidHttpUrl(val),
            `${field.label} must be a valid http:// or https:// URL.`,
          );
        schema = field.is_required
          ? urlSchema.refine((v) => v.length > 0, `${field.label} is required.`)
          : urlSchema.optional();
        break;
      }
      case 'list':
      case 'multi_select': {
        let arr = z.array(z.string().trim().min(1));
        if (typeof rules.maxItems === 'number') arr = arr.max(rules.maxItems);
        if (field.is_required) arr = arr.min(1, `${field.label} requires at least one item.`);
        schema = arr;
        break;
      }
      case 'key_value_list': {
        let kv = z.array(
          z.object({
            key: z.string().trim().min(1, 'Name/Key is required'),
            value: z.string().trim().min(1, 'Value/Spec is required'),
          }),
        );
        if (typeof rules.maxItems === 'number') kv = kv.max(rules.maxItems);
        if (field.is_required) kv = kv.min(1, `${field.label} requires at least one entry.`);
        schema = kv;
        break;
      }
      default: {
        let str = z.string().trim();
        if (field.is_required) {
          const minLen = typeof rules.minLength === 'number' ? rules.minLength : 1;
          str = str.min(minLen, `${field.label} must be at least ${minLen} characters.`);
        }
        if (typeof rules.maxLength === 'number') {
          str = str.max(rules.maxLength, `${field.label} must be ${rules.maxLength} characters or fewer.`);
        }
        schema = field.is_required ? str : str.optional();
        break;
      }
    }

    shape[field.field_key] = schema;
  }

  return z.object(shape);
}

export const universalMetadataSchema = z.object({
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  estimatedBuildTime: z.string().trim().max(60).optional(),
  estimatedBudget: z.enum(['Free', 'Under ₹1,000', '₹1,000–₹5,000', '₹5,000+']),
  isOpenSource: z.boolean(),
  lookingForCollaborators: z.boolean(),
  openRolesNeeded: z.array(z.string().trim().min(1)).max(15),
  feedbackFocus: z.enum([
    'General Feedback',
    'Architecture Review',
    'Circuit/Wiring Check',
    'UI/UX Critique',
  ]),
  coBuilders: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Teammate name is required'),
        role: z.string().trim().min(1, 'Teammate role is required'),
      }),
    )
    .max(20),
  remixedFrom: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isValidHttpUrl(val) || /^[a-z0-9-]+$/.test(val), {
      message: 'Enter a valid http/https URL or project slug.',
    }),
});

export function validateEngineBlocks(
  blocks: EngineBlockConfig[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const block of blocks) {
    const val = values[block.id];

    if (block.type === 'markdown_field') {
      const str = typeof val === 'string' ? val.trim() : '';
      if (block.required && str.length < 10) {
        errors[block.id] = `${block.label} requires at least 10 characters.`;
      }
      continue;
    }

    if (block.type === 'key_value_specs') {
      const rows = Array.isArray(val)
        ? (val as Array<{ key: string; value: string }>).filter(
            (r) => r.key.trim() && r.value.trim(),
          )
        : [];
      if (block.required && rows.length === 0) {
        errors[block.id] = `${block.label} requires at least one completed specification.`;
      }
      continue;
    }

    if (block.type === 'structured_table') {
      const rows = Array.isArray(val) ? (val as Array<Record<string, string>>) : [];
      if (block.required && rows.length === 0) {
        errors[block.id] = `${block.label} requires at least one row.`;
        continue;
      }
      const urlCols = (block.columns ?? []).filter((c) => c.type === 'url');
      for (const row of rows) {
        for (const col of urlCols) {
          const cell = (row[col.key] ?? '').trim();
          if (cell && !isValidHttpUrl(cell)) {
            errors[block.id] = `${col.label} must be a valid http:// or https:// URL.`;
          }
        }
      }
      continue;
    }

    if (block.type === 'embed_viewer') {
      const obj = val && typeof val === 'object' ? (val as { url?: string }) : {};
      const url = (obj.url ?? '').trim();
      if (block.required && !url) {
        errors[block.id] = `${block.label} requires a valid URL.`;
      } else if (url && !isValidHttpUrl(url)) {
        errors[block.id] = `${block.label} must be a valid http:// or https:// URL.`;
      }
      continue;
    }

    if (block.type === 'file_vault') {
      const files = Array.isArray(val)
        ? (val as Array<{ name: string; url: string }>)
        : [];
      for (const f of files) {
        if (f.url.trim() && !isValidHttpUrl(f.url)) {
          errors[block.id] = `File download URL for "${f.name || 'entry'}" must start with http:// or https://.`;
        }
      }
    }
  }

  return errors;
}
