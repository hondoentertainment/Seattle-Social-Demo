import React from 'react';
import { COPY } from '../copy';

export const PrivacyPolicy: React.FC = () => (
  <div className="max-w-3xl mx-auto space-y-8 pb-12">
    <h1 className="text-4xl font-black tracking-tight text-white">Privacy Policy</h1>
    <p className="text-slate-400 text-sm">Last updated: March 2026</p>

    <section>
      <h2 id="data-we-collect" className="text-2xl font-bold text-white mb-4">What data we collect</h2>
      <p className="text-slate-300 leading-relaxed mb-2">
        We collect and store the following to provide and improve Seattle Social:
      </p>
      <ul className="list-disc list-inside text-slate-300 space-y-2 ml-2">
        <li><strong className="text-slate-200">Account:</strong> email, display name, and profile photo (from your sign-in provider).</li>
        <li><strong className="text-slate-200">Preferences:</strong> interests, neighborhood, search radius, and location (if you enable “Use my location”).</li>
        <li><strong className="text-slate-200">Activity:</strong> events you RSVP to, save, or add to your calendar; friend connections and event invites.</li>
        <li><strong className="text-slate-200">Push notifications:</strong> device subscription data so we can send you reminders and friend-activity alerts.</li>
      </ul>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">How long we store it</h2>
      <p className="text-slate-300 leading-relaxed">
        We keep your data while your account is active. If you delete your account, we remove your profile, activities, RSVPs, and related data from our systems. Some data may remain in backups for a limited period before being purged.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Processors</h2>
      <p className="text-slate-300 leading-relaxed">
        We use <strong className="text-slate-200">Firebase</strong> (Google) for authentication and database storage, and <strong className="text-slate-200">Stripe</strong> for payment processing when you upgrade to Premium. These providers process data on our behalf under their respective privacy and data processing terms.
      </p>
    </section>

    <section>
      <h2 id="cookies" className="text-2xl font-bold text-white mb-4">Cookies</h2>
      <p className="text-slate-300 leading-relaxed">
        We use cookies and similar technologies for essential functionality (e.g. keeping you signed in) and, with your consent, for analytics to improve the product. You can accept or learn more via the consent banner when you first visit.
      </p>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Your rights</h2>
      <p className="text-slate-300 leading-relaxed mb-2">
        You can:
      </p>
      <ul className="list-disc list-inside text-slate-300 space-y-2 ml-2">
        <li><strong className="text-slate-200">Access:</strong> view and update your profile and preferences in the app.</li>
        <li><strong className="text-slate-200">Export:</strong> download a copy of your data from Profile → “Download my data”.</li>
        <li><strong className="text-slate-200">Delete:</strong> remove your account and associated data via Profile → “Delete my account” (this cannot be undone).</li>
      </ul>
    </section>

    <section>
      <h2 className="text-2xl font-bold text-white mb-4">Contact</h2>
      <p className="text-slate-300 leading-relaxed">
        For privacy questions or requests, contact us at the support email linked in the app (e.g. Help or Profile).
      </p>
    </section>
  </div>
);

export default PrivacyPolicy;
