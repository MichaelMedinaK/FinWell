import { describe, expect, it } from 'vitest';
import { friendIdOf, friendSharesSummary, sharesOwnSummary, sharesSummaryField } from '../friendship';

const friendship = { requesterId: 'a', addresseeId: 'b', requesterSharesSummary: true, addresseeSharesSummary: false };

describe('friendship summary sharing', () => {
  it('tracks each side independently', () => {
    expect(sharesOwnSummary(friendship, 'a')).toBe(true);
    expect(sharesOwnSummary(friendship, 'b')).toBe(false);
    expect(friendSharesSummary(friendship, 'b')).toBe(true);
    expect(friendSharesSummary(friendship, 'a')).toBe(false);
  });

  it('resolves the other person and the column each side controls', () => {
    expect(friendIdOf(friendship, 'a')).toBe('b');
    expect(friendIdOf(friendship, 'b')).toBe('a');
    expect(sharesSummaryField(friendship, 'a')).toBe('requesterSharesSummary');
    expect(sharesSummaryField(friendship, 'b')).toBe('addresseeSharesSummary');
  });
});
