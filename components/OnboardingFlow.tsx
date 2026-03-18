import React, { useState, useCallback } from 'react';
import type { User, Coordinates } from '../types';
import { CATEGORIES, NEIGHBORHOODS } from '../constants';
import type { Neighborhood } from '../types';
import { COPY } from '../copy';

const INTEREST_OPTIONS = CATEGORIES.filter((c) => c !== 'All');
const NEIGHBORHOOD_OPTIONS = NEIGHBORHOODS.filter((n) => n !== 'All') as Neighborhood[];

interface OnboardingFlowProps {
  user: User;
  onComplete: (updates: {
    interests: string[];
    neighborhood: Neighborhood;
    useCurrentLocation: boolean;
    lastKnownLocation?: Coordinates;
    onboardingComplete: true;
  }) => Promise<void>;
  /** Called after completion when user taps "Invite friends" (e.g. navigate to Friends tab). */
  onInviteFriends?: () => void;
}

type Step = 'interests' | 'location' | 'friends';

const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ user, onComplete, onInviteFriends }) => {
  const [step, setStep] = useState<Step>('interests');
  const [interests, setInterests] = useState<string[]>(user.interests ?? []);
  const [neighborhood, setNeighborhood] = useState<Neighborhood>(
    (user.geopreferences?.preferredNeighborhoods?.[0] as Neighborhood) ?? 'Capitol Hill'
  );
  const [useCurrentLocation, setUseCurrentLocation] = useState(
    user.geopreferences?.useCurrentLocation ?? false
  );
  const [lastKnownLocation, setLastKnownLocation] = useState<Coordinates | undefined>(
    user.geopreferences?.lastKnownLocation
  );
  const [saving, setSaving] = useState(false);

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleUseMyLocation = useCallback(() => {
    setUseCurrentLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLastKnownLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        () => {}
      );
    }
  }, []);

  const handleNext = async () => {
    if (step === 'interests') {
      setStep('location');
      return;
    }
    if (step === 'location') {
      setStep('friends');
      return;
    }
    // step === 'friends' -> complete
    setSaving(true);
    try {
      await onComplete({
        interests,
        neighborhood,
        useCurrentLocation,
        lastKnownLocation: lastKnownLocation ?? user.geopreferences?.lastKnownLocation,
        onboardingComplete: true,
      });
      onInviteFriends?.();
    } finally {
      setSaving(false);
    }
  };

  const handleSkipFriends = async () => {
    setSaving(true);
    try {
      await onComplete({
        interests,
        neighborhood,
        useCurrentLocation,
        lastKnownLocation: lastKnownLocation ?? user.geopreferences?.lastKnownLocation,
        onboardingComplete: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const canContinueInterests = interests.length >= 3 && interests.length <= 10;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-sm p-4 safe-area-padding">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-8">
          <h2 className="text-2xl font-black text-white mb-1">{COPY.onboardingTitle}</h2>

          {step === 'interests' && (
            <>
              <p className="text-slate-400 mb-6">{COPY.onboardingStepInterestsSubline}</p>
              <p className="text-lg font-bold text-white mb-4">{COPY.onboardingStepInterests}</p>
              <div className="flex flex-wrap gap-2 mb-8">
                {INTEREST_OPTIONS.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`min-h-[44px] min-w-[44px] px-4 py-3 rounded-2xl font-bold text-sm transition-all border ${
                      interests.includes(interest)
                        ? 'bg-cyan-500 text-slate-900 border-cyan-500'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
              <p className="text-slate-500 text-sm mb-6">
                {interests.length} selected (pick 3–5)
              </p>
              <button
                type="button"
                onClick={handleNext}
                disabled={!canContinueInterests}
                className="w-full min-h-[44px] py-3 px-6 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {COPY.onboardingContinue}
              </button>
            </>
          )}

          {step === 'location' && (
            <>
              <p className="text-slate-400 mb-6">{COPY.onboardingStepLocationSubline}</p>
              <p className="text-lg font-bold text-white mb-4">{COPY.onboardingStepLocation}</p>
              <div className="space-y-4 mb-6">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className={`w-full min-h-[44px] flex items-center justify-center gap-3 rounded-2xl font-bold border transition-all ${
                    useCurrentLocation
                      ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  <i className="fas fa-location-crosshairs" aria-hidden />
                  {COPY.onboardingUseMyLocation}
                </button>
                <label className="block text-slate-500 text-sm font-medium">
                  {COPY.onboardingSelectNeighborhood}
                </label>
                <select
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value as Neighborhood)}
                  className="w-full min-h-[44px] bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-slate-200 font-medium focus:ring-2 focus:ring-cyan-500 outline-none"
                >
                  {NEIGHBORHOOD_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="w-full min-h-[44px] py-3 px-6 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-all"
              >
                {COPY.onboardingContinue}
              </button>
            </>
          )}

          {step === 'friends' && (
            <>
              <p className="text-slate-400 mb-6">{COPY.onboardingStepFriendsSubline}</p>
              <p className="text-lg font-bold text-white mb-6">{COPY.onboardingStepFriends}</p>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={saving}
                  className="w-full min-h-[44px] py-3 px-6 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 disabled:opacity-50 transition-all"
                >
                  {saving ? COPY.saving : COPY.onboardingInviteFriends}
                </button>
                <button
                  type="button"
                  onClick={handleSkipFriends}
                  disabled={saving}
                  className="w-full min-h-[44px] py-3 px-6 bg-slate-800 text-slate-300 font-bold rounded-2xl border border-slate-700 hover:bg-slate-700 disabled:opacity-50 transition-all"
                >
                  {COPY.onboardingSkip}
                </button>
              </div>
              <p className="text-slate-500 text-sm mt-4 text-center">
                {COPY.inviteFriendsAnytime}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingFlow;
