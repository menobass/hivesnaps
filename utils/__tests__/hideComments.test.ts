import { countHidden, hideComments, isMarkedHidden, markHidden } from '../hideComments';

type C = { id: string; replies?: C[] };
const c = (id: string, replies?: C[]): C => ({ id, replies });
const ids = (list: C[]): unknown => list.map(x => (x.replies?.length ? [x.id, ids(x.replies)] : x.id));

it("drops hidden comments but keeps their replies, moved up into their place", () => {
    const tree = [c('a', [c('game', [c('human1'), c('human2', [c('deep')])])]), c('b')];
    expect(ids(hideComments(tree, x => x.id === 'game'))).toEqual([['a', ['human1', ['human2', ['deep']]]], 'b']);
});

it('hides nested hidden replies too, and leaves an untouched tree as it was', () => {
    const tree = [c('a', [c('x', [c('x')])])];
    expect(ids(hideComments(tree, x => x.id === 'x'))).toEqual(['a']);
    expect(ids(hideComments(tree, () => false))).toEqual([['a', [['x', ['x']]]]]);
});

it('counts hidden comments at every depth', () => {
    const tree = [c('a', [c('x', [c('x'), c('b')])]), c('x')];
    expect(countHidden(tree, x => x.id === 'x')).toBe(3);
    expect(countHidden(tree, () => false)).toBe(0);
});

it('marks hidden comments instead of dropping them, keeping the tree as it is', () => {
    const tree = [c('a', [c('x', [c('b')])])];
    const marked = markHidden(tree, x => x.id === 'x');
    expect(ids(marked)).toEqual([['a', [['x', ['b']]]]]);
    const flat = [marked[0], marked[0].replies![0], marked[0].replies![0].replies![0]];
    expect(flat.map(isMarkedHidden)).toEqual([false, true, false]);
    expect(isMarkedHidden(tree[0].replies![0])).toBe(false);
});
