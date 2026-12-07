import { z } from 'zod';
import type { ProjectTypeField } from '../../lib/types.ts';
import { isValidHttpUrl } from '../../lib/validation.ts';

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
