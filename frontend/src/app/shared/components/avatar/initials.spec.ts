import { describe, expect, it } from 'vitest';
import { avatarHue, initialsOf } from './initials';

describe('initialsOf', () => {
  it.each([
    ['Alice Partner', 'AP'],
    ['alice.partner', 'AP'],
    ['emma.creator@example.com', 'EC'],
    ['Mary Ann van Dyke', 'MD'],
    ['admin', 'AD'],
    ['Élodie Marchand', 'ÉM'],
    ['', '?'],
    [null, '?'],
  ])('%s gives %s', (name, expected) => expect(initialsOf(name)).toBe(expected));

  it('gives a name the same colour whatever its case', () => {
    expect(avatarHue('Alice Partner')).toBe(avatarHue('alice partner'));
  });
});
