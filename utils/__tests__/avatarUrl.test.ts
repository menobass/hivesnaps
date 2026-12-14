import { getAvatarImageUrl } from '../avatarUrl';

describe('getAvatarImageUrl', () => {
  it('builds one host’s URL, lowercase, full size by default', () => {
    expect(getAvatarImageUrl(' Meno ')).toBe('https://images.ecency.com/u/meno/avatar/original');
    // Ecency ignores "small"; it only resizes for a pixel count.
    expect(getAvatarImageUrl('hive-178315', 'small')).toBe('https://images.ecency.com/u/hive-178315/avatar/128');
  });

  it('gives nothing for a missing name', () => {
    expect(getAvatarImageUrl('')).toBe('');
    expect(getAvatarImageUrl(null)).toBe('');
    expect(getAvatarImageUrl(undefined)).toBe('');
  });
});
