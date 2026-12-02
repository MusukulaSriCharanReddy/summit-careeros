import { useState } from 'react';
import { ArrowRight, UserCheck } from 'lucide-react';
import {
  HOURS_OPTIONS,
  INTEREST_OPTIONS,
  RIASEC_ITEMS,
  SAMPLE_STUDENT_PROFILE,
  STAGES,
  STRENGTH_OPTIONS,
} from '../data/catalog.ts';
import type { RiasecAnswer, RiasecKey, StageId, UserProfile } from '../types/career.ts';
import { MountainPeakLogo } from './Header.tsx';

interface OnboardingScreenProps {
  initialProfile: UserProfile;
  onSubmit: (profile: UserProfile) => void;
}

const RIASEC_ANSWERS: RiasecAnswer[] = ['No', 'Somewhat', 'Love it'];

export function OnboardingScreen({ initialProfile, onSubmit }: OnboardingScreenProps) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [sampleLoaded, setSampleLoaded] = useState(false);

  const selectedStageObj = STAGES.find((s) => s.id === profile.stage) ?? STAGES[0];

  const toggleItem = (list: string[], item: string): string[] =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

  const handleLoadSample = () => {
    setProfile({
      ...SAMPLE_STUDENT_PROFILE,
      interests: [...SAMPLE_STUDENT_PROFILE.interests],
      strengths: [...SAMPLE_STUDENT_PROFILE.strengths],
      riasec: { ...SAMPLE_STUDENT_PROFILE.riasec },
    });
    setValidationError(null);
    setSampleLoaded(true);
  };

  const handleRiasecChange = (key: RiasecKey, answer: RiasecAnswer) => {
    setProfile((prev) => ({
      ...prev,
      riasec: { ...prev.riasec, [key]: answer },
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      setValidationError('Please enter your name so Summit can personalize your Career OS.');
      return;
    }
    if (profile.interests.length === 0) {
      setValidationError('Pick at least one interest area that sounds curious to you.');
      return;
    }
    setValidationError(null);
    onSubmit({
      ...profile,
      name: profile.name.trim(),
      details: profile.details.trim(),
      location: profile.location.trim(),
      subjectsHobbies: profile.subjectsHobbies.trim(),
      existingSkills: profile.existingSkills.trim(),
      dreamGoal: profile.dreamGoal.trim(),
    });
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-sm font-medium text-sky-700">
            <MountainPeakLogo className="w-5 h-5" />
            <span>From career confusion to career clarity</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
            Tell Summit about where you are today
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Share a few honest details about your studies, interests, and time. Summit builds a practical, India-ready career plan you can edit and follow at your own pace.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-200/80 rounded-xl hover:bg-sky-100/80 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <UserCheck className="w-4 h-4" aria-hidden="true" />
          <span>Try the Class 10 sample student</span>
        </button>
      </div>

      {sampleLoaded && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-sky-50/90 border border-sky-200/70 text-sm text-sky-900 flex items-center justify-between gap-4">
          <span>
            Loaded sample profile: <strong>Ravi</strong> (Class 10, SSC 82%, Hyderabad). Feel free to edit anything or build the Career OS right away.
          </span>
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 sm:p-10 space-y-10"
      >
        {/* Section 1: About you */}
        <section className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">1. About you</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Used to match streams, degrees, entrance exams, and opportunities to your stage.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="student-name" className="block text-sm font-medium text-slate-700">
                Your name <span className="text-sky-600">*</span>
              </label>
              <input
                id="student-name"
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                placeholder="e.g., Ravi, Ananya, Kabir"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="student-location" className="block text-sm font-medium text-slate-700">
                City / State
              </label>
              <input
                id="student-location"
                type="text"
                value={profile.location}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                placeholder="e.g., Hyderabad, Telangana"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span id="stage-group-label" className="block text-sm font-medium text-slate-700">
              Current stage <span className="text-sky-600">*</span>
            </span>
            <div role="group" aria-labelledby="stage-group-label" className="flex flex-wrap gap-2">
              {STAGES.map((stage) => {
                const active = profile.stage === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setProfile({ ...profile, stage: stage.id as StageId })}
                    className={`px-3.5 py-2 text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {stage.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="student-details" className="block text-sm font-medium text-slate-700">
              Education or work details (board, stream, degree, marks)
            </label>
            <input
              id="student-details"
              type="text"
              value={profile.details}
              onChange={(e) => setProfile({ ...profile, details: e.target.value })}
              placeholder={selectedStageObj.detailsPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
            />
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Section 2: Interests & Strengths */}
        <section className="space-y-7">
          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">2. Interests & strengths</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Pick as many areas as genuinely appeal to you.
              </p>
            </div>

            <div className="space-y-2">
              <span id="interests-group-label" className="block text-sm font-medium text-slate-700">
                Areas of interest <span className="text-sky-600">*</span>
              </span>
              <div role="group" aria-labelledby="interests-group-label" className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => {
                  const selected = profile.interests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() =>
                        setProfile({
                          ...profile,
                          interests: toggleItem(profile.interests, interest),
                        })
                      }
                      aria-pressed={selected}
                      className={`px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                        selected
                          ? 'bg-sky-50 text-sky-800 border-sky-300 font-medium'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span id="strengths-group-label" className="block text-sm font-medium text-slate-700">
              Your natural strengths
            </span>
            <div role="group" aria-labelledby="strengths-group-label" className="flex flex-wrap gap-2">
              {STRENGTH_OPTIONS.map((strength) => {
                const selected = profile.strengths.includes(strength);
                return (
                  <button
                    key={strength}
                    type="button"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        strengths: toggleItem(profile.strengths, strength),
                      })
                    }
                    aria-pressed={selected}
                    className={`px-3.5 py-2 text-sm rounded-xl border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      selected
                        ? 'bg-sky-50 text-sky-800 border-sky-300 font-medium'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {strength}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="subjects-hobbies" className="block text-sm font-medium text-slate-700">
                Favourite subjects or hobbies
              </label>
              <input
                id="subjects-hobbies"
                type="text"
                value={profile.subjectsHobbies}
                onChange={(e) => setProfile({ ...profile, subjectsHobbies: e.target.value })}
                placeholder="e.g., Maths, computers, drawing, cricket"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="existing-skills" className="block text-sm font-medium text-slate-700">
                Skills you already have
              </label>
              <input
                id="existing-skills"
                type="text"
                value={profile.existingSkills}
                onChange={(e) => setProfile({ ...profile, existingSkills: e.target.value })}
                placeholder="e.g., Basic Python, Excel, video editing, or None yet"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="dream-goal" className="block text-sm font-medium text-slate-700">
                Dream or career goal
              </label>
              <input
                id="dream-goal"
                type="text"
                value={profile.dreamGoal}
                onChange={(e) => setProfile({ ...profile, dreamGoal: e.target.value })}
                placeholder="Not sure yet? That's okay"
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <span id="hours-group-label" className="block text-sm font-medium text-slate-700">
                Hours per week
              </span>
              <div
                role="group"
                aria-labelledby="hours-group-label"
                className="grid grid-cols-5 gap-1.5 p-1 bg-slate-100/80 rounded-xl"
              >
                {HOURS_OPTIONS.map((hrs) => {
                  const active = profile.hoursPerWeek === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setProfile({ ...profile, hoursPerWeek: hrs })}
                      className={`py-2 text-xs font-mono tabular-nums font-medium rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-sky-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {hrs}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <hr className="border-slate-100" />

        {/* Section 3: Quick interest check (RIASEC) */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">3. Quick interest check</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              How much do you enjoy each kind of activity? There are no right or wrong answers.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
            {RIASEC_ITEMS.map((item) => {
              const current = profile.riasec[item.key];
              return (
                <div
                  key={item.key}
                  className="p-4 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{item.statement}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
                  </div>

                  <div
                    role="group"
                    aria-label={item.statement}
                    className="inline-flex p-1 bg-slate-100/90 rounded-lg shrink-0 self-start sm:self-center"
                  >
                    {RIASEC_ANSWERS.map((ans) => {
                      const active = current === ans;
                      return (
                        <button
                          key={ans}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleRiasecChange(item.key, ans)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-white text-sky-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {ans}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {validationError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900"
          >
            {validationError}
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-slate-500">
            Saved privately in your browser. You can change your path anytime.
          </p>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <span>Build my Career OS</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </main>
  );
}
