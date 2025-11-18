import { describe, it, expect } from 'vitest';
import {
  vesselRecordValidationSchema,
  vesselRecordDefaultValues,
} from './vesselRecordValidation';

describe('vesselRecordValidationSchema', () => {
  const validData = {
    imoNumber: '123456',
    name: 'Ever Strong',
    vesselOwner: 'OwnerCo',
    vesselOperator: 'OperatorCo',
    length: 100,
    beam: 20,
    draft: 5,
    vesselTypeId: 1,
  };

  it('accepts valid vessel record data', () => {
    const result = vesselRecordValidationSchema.safeParse(validData);

    expect(result.success).toBe(true);
  });

  it('rejects IMO Number that is not 6 digits', () => {
    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      imoNumber: '12345', // only 5 digits
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      'IMO Number must be exactly 6 digits'
    );
  });

  it('rejects empty name, vesselOwner, vesselOperator', () => {
    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      name: '',
      vesselOwner: '',
      vesselOperator: '',
    });

    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((i) => i.message);

    expect(messages).toContain('Vessel Record name is required');
    expect(messages).toContain('Vessel Owner is required');
    expect(messages).toContain('Vessel Operator is required');
  });

  it('rejects name exceeding 100 characters', () => {
    const longName = 'a'.repeat(101);

    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      name: longName,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      'Name must be at most 100 characters'
    );
  });

  it('rejects negative or zero numeric fields (length, beam, draft)', () => {
    const invalid = {
      ...validData,
      length: 0,
      beam: -1,
      draft: 0,
    };

    const result = vesselRecordValidationSchema.safeParse(invalid);
    const messages = result.error?.issues.map((i) => i.message);

    expect(result.success).toBe(false);
    expect(messages).toContain('Length must be positive.');
    expect(messages).toContain('Beam must be positive.');
    expect(messages).toContain('Draft must be positive.');
  });

  it('rejects vesselTypeId < 1', () => {
    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      vesselTypeId: 0,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      'Vessel Type is required'
    );
  });

  it('rejects when beam is greater than or equal to length', () => {
    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      beam: 120,
    });

    expect(result.success).toBe(false);

    const issue = result.error?.issues.find((i) => i.path.includes('beam'));
    expect(issue?.message).toBe('Beam cannot be greater than length.');
  });

  it('rejects when draft is too large compared to beam', () => {
    const result = vesselRecordValidationSchema.safeParse({
      ...validData,
      beam: 20,
      draft: 15,
    });

    expect(result.success).toBe(false);

    const issue = result.error?.issues.find((i) => i.path.includes('draft'));
    expect(issue?.message).toBe(
      'Draft is unrealistically large compared to beam.'
    );
  });

  it('matches the default values shape', () => {
    const result = vesselRecordValidationSchema.safeParse(
      vesselRecordDefaultValues
    );

    expect(result.success).toBe(false); // defaults are intentionally invalid
    expect(typeof vesselRecordDefaultValues).toBe('object');
  });
});
