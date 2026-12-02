import { describe, expect, it } from 'vitest';
import { ALPHABET, randomSix, SIX, sixFrom, slug } from '../worker/invites';

describe('invite codes', () => {
  it('makes 6 easy-to-type characters', () => {
    for (let i = 0; i < 500; i++) expect(randomSix()).toMatch(SIX);
    expect(ALPHABET).not.toMatch(/[01ilo]/);
  });

  it('reads the code from a full link part or the bare 6 characters', () => {
    expect(sixFrom('kako-x7k2pq')).toBe('x7k2pq');
    expect(sixFrom(' X7K2PQ ')).toBe('x7k2pq');
    expect(sixFrom('x7k2p')).toBeNull();
    expect(sixFrom('kako-x7k2p0')).toBeNull();
  });

  it('turns a first name into a link-friendly word', () => {
    expect(slug('Kako')).toBe('kako');
    expect(slug('Zoë')).toBe('zoe');
    expect(slug('Mary Jane')).toBe('maryjane');
  });
});
