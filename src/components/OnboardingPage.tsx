import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  Check, 
  ShoppingBag, 
  Video, 
  Zap, 
  Gem, 
  Scale, 
  Laptop, 
  Shirt, 
  Footprints, 
  Sparkle, 
  Gamepad2, 
  Home, 
  Watch, 
  Dumbbell,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserProfile, BudgetPreferenceType, UserPurposeType, OnboardingPayload } from '../types';

interface OnboardingPageProps {
  user: UserProfile | null;
  onComplete: (updatedUser: UserProfile) => void;
  onSkip?: () => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  user,
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    user?.interests && user.interests.length > 0 ? user.interests : ['Tech', 'Sneaker']
  );
  const [budgetPreference, setBudgetPreference] = useState<BudgetPreferenceType>(
    user?.budgetPreference || 'BALANCED'
  );
  const [purpose, setPurpose] = useState<UserPurposeType>(
    user?.purpose || 'SHOPPER'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const INTEREST_OPTIONS = [
    { id: 'Sneaker', label: 'Sneakers & Shoes', icon: Footprints, count: '1.2K+ Videos' },
    { id: 'Tech', label: 'Tech & Gadgets', icon: Laptop, count: '3.4K+ Videos' },
    { id: 'Streetwear', label: 'Streetwear & Fashion', icon: Shirt, count: '2.1K+ Videos' },
    { id: 'Beauty', label: 'Beauty & Skincare', icon: Sparkle, count: '1.8K+ Videos' },
    { id: 'Gaming', label: 'Gaming & Consoles', icon: Gamepad2, count: '950+ Videos' },
    { id: 'Home', label: 'Home & Smart Living', icon: Home, count: '840+ Videos' },
    { id: 'Watches', label: 'Watches & Accessories', icon: Watch, count: '620+ Videos' },
    { id: 'Fitness', label: 'Fitness & Outdoors', icon: Dumbbell, count: '780+ Videos' },
  ];

  const BUDGET_OPTIONS: { id: BudgetPreferenceType; title: string; subtitle: string; desc: string; icon: any; color: string }[] = [
    {
      id: 'BUDGET_SAVER',
      title: 'Value / Deal Finder',
      subtitle: 'Maximum Savings & Discounts',
      desc: 'Prioritize steepest discounts, coupon codes, and lowest cost-per-feature products.',
      icon: Zap,
      color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    },
    {
      id: 'BALANCED',
      title: 'Mid-Tier Balanced',
      subtitle: 'Optimal Price-to-Quality Ratio',
      desc: 'High buyer ratings, official manufacturer warranty, and best everyday reliability.',
      icon: Scale,
      color: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    },
    {
      id: 'PREMIUM_LUXURY',
      title: 'Flagship & Luxury',
      subtitle: 'Top-of-the-line & Designer',
      desc: 'Discover flagship releases, limited designer collabs, and ultimate craftsmanship first.',
      icon: Gem,
      color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    },
  ];

  const PURPOSE_OPTIONS: { id: UserPurposeType; title: string; subtitle: string; desc: string; icon: any }[] = [
    {
      id: 'SHOPPER',
      title: 'Smart Shopper',
      subtitle: 'Find & Buy Products at Lowest Prices',
      desc: 'Instantly identify products in video feeds, compare verified sellers, and purchase securely.',
      icon: ShoppingBag,
    },
    {
      id: 'CREATOR_AFFILIATE',
      title: 'Creator & Affiliate',
      subtitle: 'Share Reviews & Earn Commissions',
      desc: 'Upload product review clips, add intelligent AI tags, and earn affiliate payouts on sales.',
      icon: Video,
    },
    {
      id: 'BOTH',
      title: 'Hybrid Explorer',
      subtitle: 'Shop Best Deals & Share Finds',
      desc: 'Discover lowest prices on tech/fashion while also sharing video recommendations with the community.',
      icon: Sparkles,
    },
  ];

  const toggleInterest = (id: string) => {
    if (selectedInterests.includes(id)) {
      if (selectedInterests.length > 1) {
        setSelectedInterests(selectedInterests.filter(item => item !== id));
      }
    } else {
      setSelectedInterests([...selectedInterests, id]);
    }
  };

  const handleFinish = async () => {
    setIsSubmitting(true);
    try {
      const payload: OnboardingPayload = {
        interests: selectedInterests,
        budgetPreference,
        purpose,
      };

      const res = await fetch('/api/user/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success && data.user) {
        confetti({
          particleCount: 90,
          spread: 80,
          origin: { y: 0.5 },
          colors: ['#3b82f6', '#10b981', '#ffffff'],
        });
        onComplete(data.user);
      } else {
        if (user) {
          const updated: UserProfile = {
            ...user,
            isOnboarded: true,
            interests: selectedInterests,
            budgetPreference,
            purpose,
            updatedAt: new Date().toISOString(),
          };
          onComplete(updated);
        }
      }
    } catch (err) {
      console.error('Onboarding error:', err);
      if (user) {
        onComplete({ ...user, isOnboarded: true, interests: selectedInterests, budgetPreference, purpose });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-4 sm:p-6 overflow-x-hidden selection:bg-blue-500 selection:text-white">
      {/* Ambient Mesh Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-gradient-to-b from-blue-600/15 via-indigo-600/10 to-transparent rounded-full blur-[160px]" />
        <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[160px]" />
      </div>

      {/* Main Glassmorphic Onboarding Shell */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-2xl p-6 sm:p-10 rounded-[36px] bg-gradient-to-b from-zinc-900/80 via-zinc-950/90 to-black border border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.9),0_0_60px_rgba(59,130,246,0.15)] backdrop-blur-3xl flex flex-col justify-between"
      >
        {/* Top Header & Progress Stepper */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black italic text-base shadow-[0_0_15px_rgba(37,99,235,0.6)]">
                C
              </div>
              <span className="font-bold text-sm text-white">
                Comflu Onboarding
              </span>
            </div>

            {/* Step Counter Badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-zinc-400">Step {currentStep} / 3</span>
              {onSkip && (
                <button
                  onClick={onSkip}
                  className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors ml-2"
                >
                  Skip
                </button>
              )}
            </div>
          </div>

          {/* Stepper Progress Bar */}
          <div className="w-full h-1.5 bg-white/10 rounded-full mb-8 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-400 rounded-full"
              initial={{ width: '33.33%' }}
              animate={{ width: `${(currentStep / 3) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* STEP CONTENT WITH ANIMATE PRESENCE */}
        <div className="min-h-[380px] flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {/* STEP 1: INTERESTS */}
            {currentStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col"
              >
                <div className="text-center sm:text-left mb-6">
                  <span className="text-xs font-mono text-blue-400 uppercase tracking-wider font-bold block mb-1">
                    Personalization
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Which Product Categories Interest You?
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    We'll customize your video feed and highlight relevant price drops for your tastes.
                  </p>
                </div>

                {/* Interest Chips Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const Icon = item.icon;
                    const isSelected = selectedInterests.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleInterest(item.id)}
                        className={`relative p-3.5 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between group active:scale-95 ${
                          isSelected
                            ? 'bg-blue-600/20 border-blue-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.3)]'
                            : 'bg-zinc-900/60 border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                            isSelected ? 'bg-blue-500 text-white' : 'bg-white/5 text-zinc-400 group-hover:text-white'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-xs sm:text-sm">{item.label}</div>
                          <div className="text-[10px] text-zinc-500 mt-0.5">{item.count}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 2: BUDGET PREFERENCE */}
            {currentStep === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col"
              >
                <div className="text-center sm:text-left mb-6">
                  <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider font-bold block mb-1">
                    Price Targeting
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    What is Your Budget Preference?
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    Our AI ranking algorithm tailors suggestions to your preferred price tier.
                  </p>
                </div>

                {/* 3 Budget Option Cards */}
                <div className="flex flex-col gap-3 my-2">
                  {BUDGET_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const isSelected = budgetPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBudgetPreference(opt.id)}
                        className={`p-4 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between group active:scale-[0.99] ${
                          isSelected
                            ? 'bg-blue-600/15 border-blue-500 shadow-[0_0_25px_rgba(59,130,246,0.25)]'
                            : 'bg-zinc-900/60 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${opt.color}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{opt.title}</span>
                              <span className="text-[10px] text-zinc-400 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                                {opt.subtitle}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-1 sm:line-clamp-none">
                              {opt.desc}
                            </p>
                          </div>
                        </div>

                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? 'bg-blue-500 border-blue-400 text-white' : 'border-zinc-700'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 3: USER PURPOSE */}
            {currentStep === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col"
              >
                <div className="text-center sm:text-left mb-6">
                  <span className="text-xs font-mono text-purple-400 uppercase tracking-wider font-bold block mb-1">
                    Primary Goal
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    How Will You Use Comflu?
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    Shop and discover deals, share reviews as a creator, or both.
                  </p>
                </div>

                {/* Purpose Option Cards */}
                <div className="flex flex-col gap-3 my-2">
                  {PURPOSE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const isSelected = purpose === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPurpose(opt.id)}
                        className={`p-4 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between group active:scale-[0.99] ${
                          isSelected
                            ? 'bg-purple-600/15 border-purple-500 shadow-[0_0_25px_rgba(168,85,247,0.25)]'
                            : 'bg-zinc-900/60 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${
                            isSelected 
                              ? 'bg-purple-500/20 border-purple-500/40 text-purple-400' 
                              : 'bg-white/5 border-white/10 text-zinc-400'
                          }`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-sm text-white">{opt.title}</div>
                            <div className="text-xs text-purple-300/90 font-medium mt-0.5">{opt.subtitle}</div>
                            <p className="text-xs text-zinc-400 mt-1 line-clamp-1">
                              {opt.desc}
                            </p>
                          </div>
                        </div>

                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? 'bg-purple-500 border-purple-400 text-white' : 'border-zinc-700'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-white/10">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => (prev - 1) as any)}
              className="px-5 py-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-2 transition-all"
              id="btn-onboarding-back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => (prev + 1) as any)}
              className="px-6 py-3 rounded-full bg-white text-black font-extrabold text-xs sm:text-sm flex items-center gap-2 hover:bg-zinc-200 active:scale-95 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)]"
              id="btn-onboarding-next"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              disabled={isSubmitting}
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2.5 hover:from-blue-500 hover:to-indigo-400 active:scale-95 transition-all shadow-[0_0_30px_rgba(37,99,235,0.5)] disabled:opacity-50"
              id="btn-onboarding-finish"
            >
              <Sparkles className="w-4 h-4 text-white animate-spin-slow" />
              <span>{isSubmitting ? 'Saving Profile...' : 'Complete & Start Browsing'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
