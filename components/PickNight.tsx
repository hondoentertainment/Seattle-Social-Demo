import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import type { Event } from '../types';
import { getEvents } from '../lib/events';
import { getCityEvents } from '../lib/cityEvents';
import { byStart, formatEventDate, formatEventTime, isUpcoming, todayInSeattle } from '../lib/dates';
import { downloadIcsForEvent } from '../lib/calendar';
import {
  decodePoll, eventFromOption, hasVoted, MAX_OPTIONS, mergePolls, optionFromEvent, pollUrl, rankOptions, readPolls,
  rememberPoll, withVote, type Answer, type Poll, type PollOption, type Tally,
} from '../lib/poll';

const input = 'w-full min-h-[44px] bg-slate-900 border border-slate-600 rounded-xl px-4 py-2 text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400';
const primary = 'min-h-[44px] px-6 py-3 rounded-xl bg-cyan-400 text-slate-950 font-black hover:bg-cyan-300 disabled:opacity-50';
const secondary = 'min-h-[44px] px-5 py-2 rounded-xl border border-slate-600 text-slate-100 font-bold hover:bg-slate-800';
const panel = 'bg-slate-900 border border-slate-800 rounded-2xl p-5';

const whenText = (o: PollOption) => `${formatEventDate(o.date)}${o.time ? `, ${formatEventTime(o.time)}` : ''}`;
const secondsNow = () => Math.floor(Date.now() / 1000);
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

/** Opens to anyone with the link: this page sits outside the sign-in screen. */
export default function PickNight() {
  const { hash } = useLocation();
  const code = hash.slice(1);
  const linked = useMemo(() => (code ? decodePoll(code) : null), [code]);
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Helmet><title>Pick a night | Seattle Social</title></Helmet>
      <header className="border-b border-slate-800">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="font-black tracking-tighter text-lg">SEATTLE SOCIAL</Link>
          {code && <Link to="/pick" className="min-h-[44px] flex items-center text-cyan-300 font-bold hover:underline">Start your own</Link>}
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {!code ? <NewPoll /> : linked ? <PollPage key={linked.id} linked={linked} /> : (
          <section className={panel}>
            <h1 className="text-2xl font-black mb-2">This link is incomplete</h1>
            <p className="text-slate-300 mb-4">Part of it may have been cut off when it was copied. Ask for it again, or start a new vote.</p>
            <Link to="/pick" className={`${primary} inline-block`}>Start a new vote</Link>
          </section>
        )}
      </main>
    </div>
  );
}

function NewPoll() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const addId = params.get('add');
  const [events, setEvents] = useState<Event[] | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [title, setTitle] = useState('');
  const [host, setHost] = useState('');
  const [search, setSearch] = useState('');
  const [own, setOwn] = useState({ title: '', venue: '', date: '', time: '' });
  const [earlier] = useState(readPolls);

  useEffect(() => {
    // Signed-out visitors can't read members' events, but the city's list is open to all.
    getEvents().catch(() => getCityEvents()).then((all) => {
      const list = all.filter((e) => e.date && isUpcoming(e)).sort(byStart);
      setEvents(list);
      const first = list.find((e) => e.id === addId);
      if (first) setOptions([optionFromEvent(first)]);
    });
  }, [addId]);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (events ?? []).filter((e) => {
    const text = `${e.title} ${e.venue} ${e.neighborhood} ${e.category}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const isFull = options.length >= MAX_OPTIONS;
  const picked = (e: Event) => options.some((o) => o.eventId === e.id);

  const create = (submit: React.FormEvent) => {
    submit.preventDefault();
    const poll: Poll = withVote(
      { id: crypto.randomUUID(), title: title.trim(), host: host.trim(), options, votes: [] },
      { name: host, answers: options.map(() => 'y'), at: secondsNow() },
    );
    rememberPoll({ poll, myName: host.trim(), isHost: true });
    navigate(pollUrl(poll).slice(pollUrl(poll).indexOf('/pick')));
  };

  return (
    <>
      <div>
        <h1 className="text-4xl font-black tracking-tight mb-2">Pick a night</h1>
        <p className="text-slate-300">Choose a few options and send one link. Friends tap what works for them. Nobody needs an account.</p>
      </div>

      {earlier.length > 0 && (
        <section className={panel}>
          <h2 className="font-bold mb-2">Your votes</h2>
          <ul>{earlier.slice(0, 5).map(({ poll }) => (
            <li key={poll.id}><a href={pollUrl(poll)} className="min-h-[44px] inline-flex items-center text-cyan-300 font-bold hover:underline">{poll.title}</a> <span className="text-slate-400 text-sm">{people(poll.votes.length)} answered</span></li>
          ))}</ul>
        </section>
      )}

      <section className={panel}>
        <h2 className="text-xl font-bold mb-1">1. Choose 2 to {MAX_OPTIONS} options</h2>
        {options.length > 0 && (
          <ul className="my-4 space-y-2" aria-label="Chosen options">
            {options.map((o, i) => (
              <li key={`${o.title}-${o.date}-${i}`} className="flex items-center gap-3 bg-slate-800 rounded-xl pl-4">
                <div className="flex-1 min-w-0 py-2"><p className="font-bold break-words">{o.title}</p><p className="text-sm text-slate-300">{whenText(o)}{o.venue && `, ${o.venue}`}</p></div>
                <button type="button" onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label={`Remove ${o.title}`} className="w-11 h-11 shrink-0 text-slate-300 hover:text-white"><i className="fas fa-times" aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {isFull ? <p className="text-slate-300">That's the most one vote can hold.</p> : (
          <>
            <label className="block mt-3"><span className="text-sm font-bold">Find an event</span>
              <input className={`${input} mt-1`} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, venue or neighborhood" /></label>
            {events === null ? <p className="mt-3 text-slate-300" role="status">Loading events...</p> : (
              <ul className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-800" aria-label="Events" tabIndex={0}>
                {matches.slice(0, 40).filter((e) => !picked(e)).map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2">
                    <div className="flex-1 min-w-0"><p className="font-bold break-words">{e.title}{e.source === 'sample' && <span className="ml-2 px-2 py-0.5 rounded bg-amber-300 text-slate-950 text-xs">Sample</span>}</p><p className="text-sm text-slate-300">{whenText(e)}, {e.venue}</p></div>
                    <button type="button" className={secondary} aria-label={`Add ${e.title}`} onClick={() => setOptions([...options, optionFromEvent(e)])}>Add</button>
                  </li>
                ))}
                {matches.length === 0 && <li className="py-3 text-slate-300">No events match.</li>}
              </ul>
            )}
            <form className="mt-5 pt-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3"
              onSubmit={(e) => { e.preventDefault(); setOptions([...options, { ...own, title: own.title.trim(), venue: own.venue.trim() }]); setOwn({ title: '', venue: '', date: '', time: '' }); }}>
              <h3 className="font-bold sm:col-span-2">Or add your own idea</h3>
              <label className="text-sm font-bold">What<input className={`${input} mt-1 font-normal`} required maxLength={120} value={own.title} onChange={(e) => setOwn({ ...own, title: e.target.value })} placeholder="Dinner at ours" /></label>
              <label className="text-sm font-bold">Where (optional)<input className={`${input} mt-1 font-normal`} maxLength={120} value={own.venue} onChange={(e) => setOwn({ ...own, venue: e.target.value })} /></label>
              <label className="text-sm font-bold">Day<input className={`${input} mt-1 font-normal [color-scheme:dark]`} type="date" required min={todayInSeattle()} value={own.date} onChange={(e) => setOwn({ ...own, date: e.target.value })} /></label>
              <label className="text-sm font-bold">Time (optional)<input className={`${input} mt-1 font-normal [color-scheme:dark]`} type="time" value={own.time} onChange={(e) => setOwn({ ...own, time: e.target.value })} /></label>
              <button className={`${secondary} sm:col-span-2`}>Add this idea</button>
            </form>
          </>
        )}
      </section>

      <form className={`${panel} space-y-4`} onSubmit={create}>
        <h2 className="text-xl font-bold">2. Name it and get the link</h2>
        <label className="block text-sm font-bold">What's it for?<input className={`${input} mt-1 font-normal`} required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Friday out" /></label>
        <label className="block text-sm font-bold">Your name<input className={`${input} mt-1 font-normal`} required maxLength={40} autoComplete="given-name" value={host} onChange={(e) => setHost(e.target.value)} /></label>
        <button className={primary} disabled={options.length < 2}>Create the vote</button>
        {options.length < 2 && <p className="text-sm text-slate-300">Add {options.length === 0 ? 'two options' : 'one more option'} first.</p>}
      </form>
    </>
  );
}

const CHOICES: { value: Answer; label: string; on: string }[] = [
  { value: 'y', label: 'Yes', on: 'bg-emerald-400 text-slate-950 border-emerald-400' },
  { value: 'm', label: 'Maybe', on: 'bg-amber-300 text-slate-950 border-amber-300' },
  { value: 'n', label: 'No', on: 'bg-rose-300 text-slate-950 border-rose-300' },
];

function PollPage({ linked }: { linked: Poll }) {
  const navigate = useNavigate();
  const [known] = useState(() => readPolls().find((r) => r.poll.id === linked.id));
  const [poll, setPoll] = useState(() => (known ? mergePolls(known.poll, linked) : linked));
  const [myName, setMyName] = useState(known?.myName ?? '');
  const isHost = known?.isHost ?? false;
  const mine = poll.votes.find((v) => myName && v.name.toLowerCase() === myName.toLowerCase());
  const [editing, setEditing] = useState(!mine);
  const [name, setName] = useState(myName);
  const [answers, setAnswers] = useState<(Answer | null)[]>(mine?.answers ?? poll.options.map(() => null));
  const [isTaken, setTaken] = useState(false);
  const [note, setNote] = useState('');

  const keep = useCallback((next: Poll, as: string) => {
    setPoll(next);
    rememberPoll({ poll: next, myName: as || undefined, isHost });
    // The address bar always holds everything known so far, so copying it works too.
    navigate({ hash: pollUrl(next).split('#')[1] }, { replace: true });
  }, [isHost, navigate]);

  // Someone else's link opened in the same tab: add what it carries.
  useEffect(() => {
    setPoll((current) => {
      const next = mergePolls(current, linked);
      rememberPoll({ poll: next, myName: myName || undefined, isHost });
      return next;
    });
  }, [linked, myName, isHost]);

  const ranked = rankOptions(poll);
  const best = ranked[0];
  const chosen = poll.chosen && poll.options[poll.chosen.option];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasVoted(poll, name) && name.trim().toLowerCase() !== myName.toLowerCase() && !isTaken) { setTaken(true); return; }
    setMyName(name.trim());
    keep(withVote(poll, { name, answers: answers as Answer[], at: Math.max(secondsNow(), (mine?.at ?? 0) + 1) }), name.trim());
    setEditing(false);
    setTaken(false);
    setNote('');
  };

  const share = async (text: string) => {
    const url = pollUrl(poll);
    try {
      if (navigator.share) await navigator.share({ title: poll.title, text, url });
      else { await navigator.clipboard.writeText(url); setNote('Link copied. Paste it in your chat.'); }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setNote('Copy the address of this page and send that.');
    }
  };

  return (
    <>
      <div>
        <h1 className="text-3xl md:text-4xl font-black tracking-tight break-words">{poll.title}</h1>
        <p className="text-slate-300 mt-1">{poll.host} is asking. {people(poll.votes.length)} answered so far.</p>
      </div>

      {chosen && (
        <section className="bg-emerald-300 text-slate-950 rounded-2xl p-5">
          <h2 className="text-sm font-bold">It's settled</h2>
          <p className="text-2xl font-black break-words">{chosen.title}</p>
          <p className="mb-4">{whenText(chosen)}{chosen.venue && `, ${chosen.venue}`}</p>
          <button type="button" className="min-h-[44px] px-5 rounded-xl bg-slate-950 text-white font-bold" onClick={() => downloadIcsForEvent(eventFromOption(poll, poll.chosen!.option))}>Add to my calendar</button>
        </section>
      )}

      {editing ? (
        <form onSubmit={submit} className={`${panel} space-y-5`}>
          <h2 className="text-xl font-bold">What works for you?</h2>
          {poll.options.map((o, i) => (
            <fieldset key={i} className="border-t border-slate-800 pt-4">
              <legend className="sr-only">{o.title}, {whenText(o)}</legend>
              <p className="font-bold break-words" aria-hidden>{o.title}</p>
              <p className="text-sm text-slate-300 mb-2" aria-hidden>{whenText(o)}{o.venue && `, ${o.venue}`}</p>
              <div className="grid grid-cols-3 gap-2">
                {CHOICES.map((c) => (
                  <label key={c.value} className={`min-h-[44px] flex items-center justify-center rounded-xl border font-bold cursor-pointer focus-within:ring-2 focus-within:ring-cyan-300 ${answers[i] === c.value ? c.on : 'border-slate-600 text-slate-200 hover:bg-slate-800'}`}>
                    <input type="radio" required name={`option-${i}`} className="sr-only" checked={answers[i] === c.value} onChange={() => setAnswers(answers.map((a, j) => (j === i ? c.value : a)))} />{c.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <label className="block text-sm font-bold">Your name<input className={`${input} mt-1 font-normal`} required maxLength={40} autoComplete="given-name" value={name} onChange={(e) => { setName(e.target.value); setTaken(false); }} /></label>
          {isTaken && <p role="alert" className="text-amber-200">Someone already answered as {name.trim()}. If that was you, save again to replace it. If not, add your last initial.</p>}
          <button className={primary}>{isTaken ? 'Replace that answer' : 'Save my answer'}</button>
        </form>
      ) : (
        <section className={`${panel} space-y-3`}>
          <h2 className="text-xl font-bold">{isHost ? 'Send this to your friends' : `Send your answer to ${poll.host}`}</h2>
          <p className="text-slate-300">{isHost
            ? 'When a friend sends their link back, open it here and their answer is added.'
            : 'Your answer is in the link, so nobody sees it until you send it. Posting it in the group chat is easiest.'}</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primary} onClick={() => void share(isHost ? `${poll.title}: which works for you?` : `My answer for ${poll.title}`)}>{isHost ? 'Send the link' : 'Send my answer'}</button>
            <button type="button" className={secondary} onClick={() => { setEditing(true); setAnswers(mine?.answers ?? answers); }}>Change my answer</button>
          </div>
          <p role="status" className="text-emerald-300 empty:hidden">{note}</p>
        </section>
      )}

      {poll.votes.length > 0 && (
        <section className={panel}>
          <h2 className="text-xl font-bold mb-1">Where it stands</h2>
          <p className="text-slate-300 mb-4">{poll.votes.length < 2 ? 'Waiting for more answers.' : best.no.length === 0
            ? `${poll.options[best.option].title} works for everyone so far.`
            : `${poll.options[best.option].title} leaves out the fewest people.`}</p>
          <ol className="space-y-4">
            {ranked.map((t, place) => (
              <Result key={t.option} option={poll.options[t.option]} tally={t} isBest={place === 0 && poll.votes.length > 1}
                onChoose={isHost && poll.chosen?.option !== t.option ? () => keep({ ...poll, chosen: { option: t.option, at: Math.max(secondsNow(), (poll.chosen?.at ?? 0) + 1) } }, myName) : undefined} />
            ))}
          </ol>
          {isHost && poll.chosen && <p className="mt-4 text-slate-300">Send the link again so everyone sees what you settled on.</p>}
        </section>
      )}
    </>
  );
}

function Result({ option, tally, isBest, onChoose }: { option: PollOption; tally: Tally; isBest: boolean; onChoose?: () => void }) {
  const total = tally.yes.length + tally.maybe.length + tally.no.length;
  const lines = [['Yes', tally.yes], ['Maybe', tally.maybe], ['No', tally.no]] as const;
  return (
    <li className={`rounded-xl p-4 border ${isBest ? 'border-cyan-400 bg-slate-800' : 'border-slate-800'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><p className="font-bold break-words">{option.title}{isBest && <span className="ml-2 px-2 py-0.5 rounded bg-cyan-300 text-slate-950 text-xs">Best so far</span>}</p>
          <p className="text-sm text-slate-300">{whenText(option)}{option.venue && `, ${option.venue}`}</p></div>
        {onChoose && <button type="button" className={secondary} onClick={onChoose} aria-label={`Settle on ${option.title}`}>Settle on this</button>}
      </div>
      <div className="flex h-2 rounded-full overflow-hidden my-3 bg-slate-700" aria-hidden>
        <div className="bg-emerald-400" style={{ width: `${(tally.yes.length / total) * 100}%` }} />
        <div className="bg-amber-300" style={{ width: `${(tally.maybe.length / total) * 100}%` }} />
      </div>
      {lines.filter(([, names]) => names.length > 0).map(([label, names]) => <p key={label} className="text-sm break-words"><span className="font-bold">{label}:</span> {names.join(', ')}</p>)}
    </li>
  );
}
