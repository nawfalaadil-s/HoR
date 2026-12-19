// Developer: Nawfal Aadil S (Co-Founder)
import { describe, it, expect } from 'vitest';
import {
  generateUsername,
  generateUsernames,
  isValidUsername,
  isReserved,
  containsProfanity,
  validateUsername,
} from './username';

describe('Username Generator', () => {
  it('generates a username', () => {
    const name = generateUsername();
    expect(name).toBeTruthy();
    expect(name.length).toBeGreaterThanOrEqual(3);
  });

  it('generates unique usernames', () => {
    const names = generateUsernames(5);
    expect(names.length).toBe(5);
    const unique = new Set(names);
    expect(unique.size).toBe(5);
  });

  it('generates fusion style', () => {
    const name = generateUsername({ style: 'fusion' });
    expect(name).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+$/);
  });

  it('generates adjective-noun style', () => {
    const name = generateUsername({ style: 'adjective-noun' });
    expect(name).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+$/);
  });

  it('generates prefix-noun style', () => {
    const name = generateUsername({ style: 'prefix-noun' });
    expect(name).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+$/);
  });

  it('generates noun-number style', () => {
    const name = generateUsername({ style: 'noun-number' });
    expect(name).toMatch(/^[A-Z][a-z]+\d+$/);
  });
});

describe('Username Validation', () => {
  it('validates correct username', () => {
    expect(isValidUsername('CosmicRaven').valid).toBe(true);
    expect(isValidUsername('a_b_c').valid).toBe(true);
    expect(isValidUsername('User123').valid).toBe(true);
  });

  it('rejects too short', () => {
    expect(isValidUsername('ab').valid).toBe(false);
  });

  it('rejects too long', () => {
    expect(isValidUsername('a'.repeat(31)).valid).toBe(false);
  });

  it('rejects invalid characters', () => {
    expect(isValidUsername('user name').valid).toBe(false);
    expect(isValidUsername('user@name').valid).toBe(false);
    expect(isValidUsername('user-name').valid).toBe(false);
  });

  it('rejects leading digit or underscore', () => {
    expect(isValidUsername('1user').valid).toBe(false);
    expect(isValidUsername('_user').valid).toBe(false);
  });

  it('rejects trailing underscore', () => {
    expect(isValidUsername('user_').valid).toBe(false);
  });
});

describe('Username Reserved Names', () => {
  it('reserves admin names', () => {
    expect(isReserved('admin')).toBe(true);
    expect(isReserved('Admin')).toBe(true);
    expect(isReserved('ADMIN')).toBe(true);
  });

  it('reserves system names', () => {
    expect(isReserved('support')).toBe(true);
    expect(isReserved('mod')).toBe(true);
    expect(isReserved('houseofravana')).toBe(true);
  });

  it('regular names are not reserved', () => {
    expect(isReserved('cosmic')).toBe(false);
    expect(isReserved('user123')).toBe(false);
  });
});

describe('Profanity Filter', () => {
  it('detects profanity', () => {
    expect(containsProfanity('fuckyou')).toBe(true);
    expect(containsProfanity('shitpost')).toBe(true);
  });

  it('allows clean names', () => {
    expect(containsProfanity('HelloWorld')).toBe(false);
    expect(containsProfanity('CosmicRaven')).toBe(false);
  });
});

describe('Full Validation Pipeline', () => {
  it('validates completely', () => {
    expect(validateUsername('CosmicRaven').valid).toBe(true);
    expect(validateUsername('admin').valid).toBe(false);
    expect(validateUsername('ａｄｍｉｎ').valid).toBe(false);
    expect(validateUsername('аdmin').valid).toBe(false);
    expect(validateUsername(' admin').valid).toBe(false);
    expect(validateUsername('fuckyou').valid).toBe(false);
    expect(validateUsername('ab').valid).toBe(false);
  });
});