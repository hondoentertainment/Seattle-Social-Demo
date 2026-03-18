import React from 'react';

export const TermsOfService: React.FC = () => (
  <div className="max-w-3xl mx-auto space-y-8 pb-12">
    <h1 className="text-4xl font-black tracking-tight text-white">Terms of Service</h1>
    <p className="text-slate-400 text-sm">Last updated: March 2026</p>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Acceptance</h2>
      <p className="text-slate-300 leading-relaxed">
        By signing up or using Seattle Social (“Service”), you agree to these Terms. If you do not agree, do not use the Service.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Use of the service</h2>
      <p className="text-slate-300 leading-relaxed mb-2">
        You may use Seattle Social to discover events, manage RSVPs, connect with friends, and (if you choose) upgrade to Premium. You agree to:
      </p>
      <ul className="list-disc list-inside text-slate-300 space-y-2 ml-2">
        <li>Provide accurate account and profile information.</li>
        <li>Not misuse the Service (e.g. spam, harassment, or posting false or illegal content).</li>
        <li>Comply with applicable laws and our policies, including our Privacy Policy.</li>
      </ul>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Premium terms</h2>
      <p className="text-slate-300 leading-relaxed">
        Premium subscriptions are billed via Stripe (monthly or annual). You may cancel or change your plan according to the options presented at checkout. Refunds are handled per Stripe and our stated refund policy at the time of purchase.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Termination</h2>
      <p className="text-slate-300 leading-relaxed">
        We may suspend or terminate your access if you breach these Terms or for operational or legal reasons. You may terminate your account at any time via Profile → “Delete my account”. Termination does not affect any rights or obligations that by their nature should survive.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Contact</h2>
      <p className="text-slate-300 leading-relaxed">
        For questions about these Terms, contact us at the support email linked in the app.
      </p>
    </section>
  </div>
);

export default TermsOfService;
