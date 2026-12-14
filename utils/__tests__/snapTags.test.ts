import { extractHashtags } from '../hashtags';
import { snapTags } from '../snapTags';

describe('extractHashtags', () => {
  it('finds hashtags, lowercase, once each, in order', () => {
    expect(extractHashtags('#Photography at dawn #nature\n#photography #react-native')).toEqual([
      'photography',
      'nature',
      'react-native',
    ]);
  });

  it("skips anything that isn't a tag", () => {
    const text = 'see https://x.com/#anchor and page#section, my #1 fan, ##, # alone, and the end-#';
    expect(extractHashtags(text)).toEqual([]);
  });

});

describe('snapTags', () => {
  it('puts the hashtags after the Snapie tags', () => {
    expect(snapTags('Snow in Berlin #photography #nature')).toEqual(['hive-178315', 'snaps', 'photography', 'nature']);
  });

  it('keeps just the Snapie tags when there are no hashtags, and never repeats them', () => {
    expect(snapTags('hello')).toEqual(['hive-178315', 'snaps']);
    expect(snapTags('#snaps #Snaps #art')).toEqual(['hive-178315', 'snaps', 'art']);
  });

  it('stops at 10 tags', () => {
    const body = Array.from({ length: 12 }, (_, i) => `#tag${i}`).join(' ');
    expect(snapTags(body)).toHaveLength(10);
    expect(snapTags(body).slice(-1)).toEqual(['tag7']);
  });
});
