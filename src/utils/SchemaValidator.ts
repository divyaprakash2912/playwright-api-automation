import Ajv, { ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';
import * as fs from 'fs';

class SchemaValidator {
  private static instance: SchemaValidator;
  private ajv: Ajv;

  private constructor() {
    this.ajv = new Ajv({ allErrors: true });
    addFormats(this.ajv);
  }

  static getInstance(): SchemaValidator {
    if (!SchemaValidator.instance) {
      SchemaValidator.instance = new SchemaValidator();
    }
    return SchemaValidator.instance;
  }

  addSchema(id: string, schema: object): void {
    if (this.ajv.getSchema(id)) {
      this.ajv.removeSchema(id);
    }
    this.ajv.addSchema(schema, id);
  }

  validate(schemaId: string, data: unknown): { valid: boolean; errors: string[] } {
    const validateFn = this.ajv.getSchema(schemaId);
    if (!validateFn) {
      throw new Error(`Schema not found: ${schemaId}`);
    }
    const valid = validateFn(data) as boolean;
    const errors = valid
      ? []
      : (validateFn.errors as ErrorObject[]).map(
          (e) => `${e.instancePath} ${e.message}`.trim()
        );
    return { valid, errors };
  }

  validateOrThrow(schemaId: string, data: unknown): void {
    const { valid, errors } = this.validate(schemaId, data);
    if (!valid) {
      throw new Error(`Schema validation failed for "${schemaId}":\n${errors.join('\n')}`);
    }
  }

  loadFromFile(schemaPath: string): void {
    const raw = fs.readFileSync(schemaPath, 'utf-8');
    const schema = JSON.parse(raw) as { $id?: string };
    const id = schema.$id ?? schemaPath;
    this.addSchema(id, schema);
  }
}

export const schemaValidator = SchemaValidator.getInstance();
