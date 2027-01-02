import { describe, expect, it } from 'vitest';
import { decodePoll, encodePoll, mergePolls, rankOptions, withVote, type Answer, type Poll } from './poll';

const poll: Poll = {
  id: 'abc-123', title: "Zoë's birthday 🎂", host: 'Zoë',
  options: [
    { title: 'Synth Night', venue: 'Rooftop', date: '2027-03-12', time: '20:00', eventId: 'sample-synth' },
    { title: 'Brewery Walk', venue: 'Ballard', date: '2027-03-13', time: '' },
    { title: 'Gallery', venue: 'U District', date: '2027-03-11', time: '18:00' },
  ],
  votes: [],
};
const vote = (name: string, answers: string, at = 1) => ({ name, answers: answers.split('') as Answer[], at });
const code = (value: unknown) => btoa(JSON.stringify(value));

describe('poll links', () => {
  it('carry the whole poll, emoji and accents included', () => {
    const full = { ...withVote(poll, vote('Zoë', 'ymn')), chosen: { option: 1, at: 5 } };
    expect(decodePoll(encodePoll(full))).toEqual(full);
    expect(encodePoll(full)).toMatch(/^[\w-]+$/);
  });
  it('are refused when cut short or tampered with', () => {
    const good = encodePoll(poll);
    expect(decodePoll(good.slice(0, 60))).toBeNull();
    expect(decodePoll('')).toBeNull();
    expect(decodePoll('hello there')).toBeNull();
    const option = ['A', 'B', '2027-01-01', ''];
    expect(decodePoll(code([1, 'abcdef', 'T', 'H', [option], [], 0]))).toBeNull();
    expect(decodePoll(code([1, 'abcdef', 'T', 'H', [option, ['A', 'B', 'soon', '']], [], 0]))).toBeNull();
    expect(decodePoll(code([1, 'abcdef', 'T', 'H', [option, option], [['Sam', 'yx', 1]], 0]))).toBeNull();
    expect(decodePoll(code([1, 'abcdef', 'T', 'H', [option, option], [], [7, 1]]))).toBeNull();
    expect(decodePoll(code([1, 'abcdef', 'T', 'H', [option, option], [['Sam', 'yn', 1]], 0]))?.votes[0].name).toBe('Sam');
  });
});

describe('answers', () => {
  it('add up whichever order links are opened in, and the newest answer wins', () => {
    const fromAna = withVote(poll, vote('Ana', 'yyn', 1));
    const fromBen = withVote(withVote(poll, vote('ben', 'nyy', 2)), vote('Ana ', 'nnn', 3));
    const one = mergePolls(fromAna, fromBen);
    const two = mergePolls(fromBen, fromAna);
    expect(one.votes).toEqual(two.votes);
    expect(one.votes.map((v) => [v.name, v.answers.join('')])).toEqual([['ben', 'nyy'], ['Ana', 'nnn']]);
  });
  it('keep the latest decision', () => {
    expect(mergePolls({ ...poll, chosen: { option: 0, at: 9 } }, { ...poll, chosen: { option: 1, at: 4 } }).chosen?.option).toBe(0);
    expect(mergePolls(poll, { ...poll, chosen: { option: 1, at: 4 } }).chosen?.option).toBe(1);
  });
});

describe('ranking', () => {
  it('leaves out the fewest people, then prefers a firm yes, then the soonest', () => {
    expect(rankOptions(poll).map((t) => t.option)).toEqual([2, 0, 1]);
    const voted = [vote('A', 'ymy'), vote('B', 'ymy'), vote('C', 'nmy')].reduce(withVote, poll);
    expect(rankOptions(voted).map((t) => t.option)).toEqual([2, 1, 0]);
    expect(rankOptions(voted)[2]).toEqual({ option: 0, yes: ['A', 'B'], maybe: [], no: ['C'] });
  });
});
