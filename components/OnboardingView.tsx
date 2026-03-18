import React, { useState } from 'react';
import type { User, Neighborhood, Geopreferences } from '../types';
import { CATEGORIES, NEIGHBORHOODS } from '../constants';
import { COPY } from '../copy';

const INTEREST_OPTIONS = CATEGORIES.filter((c) => c !== 'All');
const NEIGHBORHOOD_OPTIONS = NEIGHBORHOODS.filter((n) => n !== 'All') as Neighborhood[];

interface OnboardingViewProps {
  user: User;
  updateProfile: (updates: Partial<Omit<User, 'id'>>) => Promise<void>;
  onComplete: (navigateTo?: string) => void;
}

const OnboardingView: React.FC<OnboardingViewProps> = ({ user, updateProfile, onComplete }) => {
  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(user.interests ?? []);
  const [neighborhood, setNeighborhood] = useState<Neighborhood>(user.neighborhood);
  const [useCurrentLocation, setUseCurrentLocation] = useState(user.geopreferences?.useCurrentLocation ?? false);
  const [saving, setSaving] = useState(false);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const canProceedInterests = selectedInterests.length >= 3 && selectedInterests.length <= 5;

  const finishOnboarding = async (navigateTo?: string) => {
    setSaving(true);
    try {
      const geopreferences: Geopreferences = {
        ...user.geopreferences,
        useCurrentLocation,
        preferredNeighborhoods: useCurrentLocation ? [] : [neighborhood],
      };
      await updateProfile({
        interests: selectedInterests,
        neighborhood,
        geopreferences,
        onboardingComplete: true,
      });
      onComplete(navigateTo);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]"
    >
      <div className="w-full max-w-lg space-y-10">
        <h1 className="text-2xl md:text-3xl font-black text-white text-center tracking-tight">
          {COPY.onboardingTitle}
        </h1>

        {step === 1 && (
          <>
            <p className="text-slate-400 text-center font-medium">{COPY.onboardingInterestsStep}</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {INTEREST_OPTIONS.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`min-h-[44px] min-w-[44px] px-5 py-3 rounded-2xl text-sm font-bold transition-all border ${
                    selectedInterests.includes(interest)
                      ? 'bg-cyan-500 text-slate-900 border-cyan-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  {interest}
                </button>
              ))}
            </div>
            <p className="text-slate-500 text-sm text-center">
              {selectedInterests.length}/5 selected (min 3)
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!canProceedInterests}
                className="min-h-[44px] px-8 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-cyan-400 transition-colors"
              >
                {COPY.next}
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-slate-400 text-center font-medium">{COPY.onboardingLocationStep}</p>
            <div className="space-y-4">
              <select
                value={useCurrentLocation ? '__use_location__' : neighborhood}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '__use_location__') {
                    setUseCurrentLocation(true);
                  } else {
                    setUseCurrentLocation(false);
                    setNeighborhood(v as Neighborhood);
                  }
                }}
                className="w-full min-h-[44px] px-4 py-3 bg-slate-800 border border-slate-700 rounded-2xl text-slate-200 font-medium focus:ring-2 focus:ring-cyan-500 outline-none"
                aria-label={COPY.onboardingSelectNeighborhood}
              >
                <option value="__use_location__">{COPY.onboardingUseMyLocation}</option>
                {NEIGHBORHOOD_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] min-w-[44px] px-6 py-3 bg-slate-800 text-slate-300 font-bold rounded-2xl border border-slate-700 hover:bg-slate-700 transition-colors"
              >
                {COPY.onboardingBack}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[44px] px-8 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors"
              >
                {COPY.next}
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-slate-400 text-center font-medium">{COPY.onboardingFriendsStep}</p>
            <p className="text-slate-500 text-sm text-center">{COPY.inviteFriendsLater}</p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => finishOnboarding()}
                disabled={saving}
                className="min-h-[44px] w-full px-8 py-3 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors disabled:opacity-50"
              >
                {COPY.getStarted}
              </button>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => finishOnboarding()}
                  disabled={saving}
                  className="min-h-[44px] flex-1 px-6 py-3 bg-slate-800 text-slate-300 font-bold rounded-2xl border border-slate-700 hover:bg-slate-700 transition-colors disabled:opacity-50"
                >
                  {COPY.skip}
                </button>
                <button
                  type="button"
                  onClick={() => finishOnboarding('friends')}
                  disabled={saving}
                  className="min-h-[44px] flex-1 px-6 py-3 border border-cyan-500/50 text-cyan-400 font-bold rounded-2xl hover:bg-cyan-500/10 transition-colors disabled:opacity-50"
                >
                  {COPY.onboardingInviteFriends}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OnboardingView;
