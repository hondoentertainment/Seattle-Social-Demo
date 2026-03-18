import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { COPY } from '../copy';

const FAQ_ITEMS: { question: string; answer: string }[] = [
  { question: COPY.helpFaqHowRsvp, answer: COPY.helpFaqHowRsvpBody },
  { question: COPY.helpFaqPremium, answer: COPY.helpFaqPremiumBody },
  { question: COPY.helpFaqInviteFriends, answer: COPY.helpFaqInviteFriendsBody },
];

export default function HelpView() {
  return (
    <>
      <Helmet>
        <title>{COPY.helpTitle} | Seattle Social</title>
        <meta name="description" content="FAQ and support for Seattle Social. How to RSVP, Premium, and invite friends." />
      </Helmet>

      <div className="max-w-2xl mx-auto space-y-10">
        <header>
          <h1 className="text-4xl font-black tracking-tight mb-2">{COPY.helpTitle}</h1>
          <p className="text-slate-500">Get answers and reach support.</p>
        </header>

        <section className="space-y-6">
          <h2 className="text-xl font-bold text-slate-200 border-b border-slate-800 pb-2">Frequently asked questions</h2>
          <ul className="space-y-6">
            {FAQ_ITEMS.map((item, i) => (
              <li key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <h3 className="font-bold text-white mb-2">{item.question}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{item.answer}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h3 className="font-bold text-white mb-2">{COPY.helpContactUs}</h3>
          <p className="text-slate-400 text-sm mb-4">
            Need more help? Email us and we’ll get back to you as soon as we can.
          </p>
          <a
            href={`mailto:${COPY.helpSupportEmail}`}
            className="text-cyan-400 font-medium hover:underline"
          >
            {COPY.helpSupportEmail}
          </a>
        </section>

        <p className="text-slate-500 text-sm">
          <Link to={COPY.statusPageUrl} className="text-cyan-400 hover:underline">
            {COPY.statusPageLabel}
          </Link>
          {' · '}
          <Link to="/" className="text-slate-400 hover:text-white">{COPY.backToDiscover}</Link>
        </p>
      </div>
    </>
  );
}
