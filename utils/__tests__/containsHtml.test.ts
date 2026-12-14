jest.mock('@react-native-async-storage/async-storage', (): Record<string, never> => ({}));
import { containsHtml } from '../contentProcessing';

describe('containsHtml', (): void => {
  it('finds tags', (): void => {
    expect(containsHtml('<p>hi</p>')).toBe(true);
    expect(containsHtml('line<br/>break')).toBe(true);
    expect(containsHtml('end</div>')).toBe(true);
  });

  it("doesn't mistake angle brackets in text for HTML", (): void => {
    expect(containsHtml('I <3 you > all')).toBe(false);
    expect(containsHtml('a < b and c > d')).toBe(false);
    expect(containsHtml('plain #text')).toBe(false);
  });
});
