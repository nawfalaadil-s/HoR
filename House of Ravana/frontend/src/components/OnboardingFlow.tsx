/**
 * Onboarding Flow - The Welcome Ceremony
 * A magical first experience that makes new members feel they belong
 */

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useKingdomHome } from '@/hooks/useLivingEngine';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Heart, Compass, Users, Trophy, Home } from 'lucide-react';

type OnboardingStage = 'welcome' | 'strengths' | 'path' | 'quest' | 'companion' | 'complete';

interface OnboardingFlowProps {
  onComplete: () => void;
}

export default function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const { user } = useAuth();
  const { data } = useKingdomHome();
  const [stage, setStage] = useState<OnboardingStage>('welcome');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [strengths, setStrengths] = useState<string[]>([]);

  const userName = user?.email?.split('@')[0] || 'Traveler';
  const kingdomGreeting = data?.home?.kingdom?.greeting;

  // Auto-advance welcome stage after 5 seconds
  useEffect(() => {
    if (stage === 'welcome') {
      const timer = setTimeout(() => {
        setStage('strengths');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [stage]);

  const handleStrengthSelect = (strength: string) => {
    setStrengths(prev => 
      prev.includes(strength) 
        ? prev.filter(s => s !== strength)
        : [...prev, strength]
    );
  };

  const handlePathSelect = (path: string) => {
    setSelectedPath(path);
    setTimeout(() => setStage('quest'), 1500);
  };

  const handleQuestComplete = () => {
    setTimeout(() => setStage('companion'), 2000);
  };

  const handleCompanionAccept = () => {
    setTimeout(() => setStage('complete'), 2000);
  };

  const handleComplete = () => {
    setTimeout(() => onComplete(), 2000);
  };

  return (
    <div className="min-h-screen cosmic-bg flex items-center justify-center p-4">
      <div className="stars-container">
        <div className="star" /><div className="star" /><div className="star" />
        <div className="star" /><div className="star" />
      </div>

      <AnimatePresence mode="wait">
        {/* Stage 1: Welcome Ceremony */}
        {stage === 'welcome' && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="max-w-2xl w-full cosmic-card p-8 md:p-12 text-center"
          >
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow"
            >
              <Home size={48} className="text-cosmic-space" />
            </motion.div>

            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-4xl md:text-5xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent mb-4"
            >
              Welcome Home, {userName}
            </motion.h1>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="text-lg text-cosmic-text/80 mb-6 font-light"
            >
              The kingdom has been waiting for you.
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 2 }}
              className="p-6 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/20 mb-6"
            >
              <p className="text-sm text-cosmic-text/70 italic mb-4">
                "Long ago, this kingdom was founded on a simple belief: that every person has something unique to give, 
                and every person deserves to feel they belong. Today, we begin your story."
              </p>
              <p className="text-xs text-cosmic-text/50">
                — Cassie, Guardian of the Kingdom
              </p>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 2.5 }}
              className="flex items-center justify-center gap-2 text-cosmic-gold"
            >
              <Sparkles size={20} />
              <span className="text-sm font-mono">Your journey begins now...</span>
              <Sparkles size={20} />
            </motion.div>
          </motion.div>
        )}

        {/* Stage 2: Strength Discovery */}
        {stage === 'strengths' && (
          <motion.div
            key="strengths"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="max-w-2xl w-full cosmic-card p-8 md:p-12"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Sparkles size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h2 className="text-2xl font-orbitron font-bold text-cosmic-text">Discover Your Strengths</h2>
                <p className="text-sm text-cosmic-text/60">Select all that resonate with you</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {[
                { id: 'creative', label: 'Creative', desc: 'I love making things' },
                { id: 'helper', label: 'Helper', desc: 'I enjoy supporting others' },
                { id: 'explorer', label: 'Explorer', desc: 'I seek new experiences' },
                { id: 'teacher', label: 'Teacher', desc: 'I like sharing knowledge' },
                { id: 'connector', label: 'Connector', desc: 'I bring people together' },
                { id: 'builder', label: 'Builder', desc: 'I create lasting things' },
              ].map(strength => (
                <button
                  key={strength.id}
                  onClick={() => handleStrengthSelect(strength.id)}
                  className={`p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                    strengths.includes(strength.id)
                      ? 'border-cosmic-gold bg-cosmic-gold/10'
                      : 'border-cosmic-gold/20 hover:border-cosmic-gold/40'
                  }`}
                >
                  <h3 className="font-semibold text-cosmic-text mb-1">{strength.label}</h3>
                  <p className="text-xs text-cosmic-text/60">{strength.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-between items-center">
              <div className="text-sm text-cosmic-text/60">
                {strengths.length} selected
              </div>
              <button
                onClick={() => setStage('path')}
                disabled={strengths.length === 0}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
              >
                Continue
              </button>
            </div>
          </motion.div>
        )}

        {/* Stage 3: Path Selection */}
        {stage === 'path' && (
          <motion.div
            key="path"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="max-w-4xl w-full cosmic-card p-8 md:p-12"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Compass size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h2 className="text-2xl font-orbitron font-bold text-cosmic-text">Choose Your Path</h2>
                <p className="text-sm text-cosmic-text/60">No wrong choice - you can always change</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[
                {
                  id: 'creator',
                  label: 'Creator',
                  icon: '🎨',
                  desc: 'Build, craft, and leave your mark on the kingdom',
                  traits: ['Creative', 'Builder', 'Innovator'],
                },
                {
                  id: 'connector',
                  label: 'Connector',
                  icon: '🤝',
                  desc: 'Bring people together and strengthen community',
                  traits: ['Helper', 'Teacher', 'Empath'],
                },
                {
                  id: 'explorer',
                  label: 'Explorer',
                  icon: '🗺️',
                  desc: 'Discover hidden places and uncover secrets',
                  traits: ['Curious', 'Adventurer', 'Seeker'],
                },
              ].map(path => (
                <button
                  key={path.id}
                  onClick={() => handlePathSelect(path.id)}
                  className={`p-6 rounded-xl border-2 transition-all duration-300 text-left hover:scale-105 ${
                    selectedPath === path.id
                      ? 'border-cosmic-gold bg-cosmic-gold/10'
                      : 'border-cosmic-gold/20 hover:border-cosmic-gold/40'
                  }`}
                >
                  <div className="text-4xl mb-3">{path.icon}</div>
                  <h3 className="text-xl font-orbitron font-bold text-cosmic-text mb-2">{path.label}</h3>
                  <p className="text-sm text-cosmic-text/60 mb-4">{path.desc}</p>
                  <div className="flex flex-wrap gap-2">
                    {path.traits.map(trait => (
                      <span key={trait} className="text-xs px-2 py-1 rounded-full bg-cosmic-gold/10 text-cosmic-gold">
                        {trait}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>

            {selectedPath && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/20 text-center"
              >
                <p className="text-sm text-cosmic-text/70">
                  {selectedPath === 'creator' && "You'll create things that last, build projects that help others, and leave your mark on the kingdom."}
                  {selectedPath === 'connector' && "You'll bring people together, strengthen bonds, and be the heart of the community."}
                  {selectedPath === 'explorer' && "You'll discover hidden places, uncover secrets, and show others new paths."}
                </p>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Stage 4: First Quest */}
        {stage === 'quest' && (
          <motion.div
            key="quest"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="max-w-2xl w-full cosmic-card p-8 md:p-12"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Trophy size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h2 className="text-2xl font-orbitron font-bold text-cosmic-text">Your First Quest</h2>
                <p className="text-sm text-cosmic-text/60">A journey begins with a single step</p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-gradient-to-br from-cosmic-terracotta/10 to-cosmic-gold/10 border border-cosmic-gold/20 mb-6">
              <h3 className="text-xl font-semibold text-cosmic-text mb-3">
                {selectedPath === 'creator' && "Create Your First Legacy Seed"}
                {selectedPath === 'connector' && "Welcome a Fellow Traveler"}
                {selectedPath === 'explorer' && "Discover the Ancient Garden"}
              </h3>
              <p className="text-sm text-cosmic-text/70 mb-4">
                {selectedPath === 'creator' && "Every great kingdom was built by someone who started small. Create something meaningful today."}
                {selectedPath === 'connector' && "The kingdom thrives because of people like you. Help someone feel welcome."}
                {selectedPath === 'explorer' && "There are hidden places in the kingdom that few have seen. One awaits you."}
              </p>
              <div className="flex items-center gap-4 text-xs text-cosmic-text/60">
                <span className="px-3 py-1 rounded-full bg-cosmic-gold/10">Easy</span>
                <span>~10 minutes</span>
                <span>+50 contribution points</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10 mb-6">
              <p className="text-sm text-cosmic-text/70 italic">
                "This is just the beginning, {userName}. Every great journey starts with a single step. 
                I'll be here to guide you along the way."
              </p>
            </div>

            <div className="flex justify-center">
              <button
                onClick={handleQuestComplete}
                className="px-8 py-4 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-lg transition-all"
              >
                Accept Quest
              </button>
            </div>
          </motion.div>
        )}

        {/* Stage 5: Companion Matching */}
        {stage === 'companion' && (
          <motion.div
            key="companion"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="max-w-2xl w-full cosmic-card p-8 md:p-12"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                <Users size={24} className="text-cosmic-space" />
              </div>
              <div>
                <h2 className="text-2xl font-orbitron font-bold text-cosmic-text">A Friend Awaits</h2>
                <p className="text-sm text-cosmic-text/60">Someone compatible is looking for you</p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/20 mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center text-2xl">
                  👤
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-cosmic-text">Alex</h3>
                  <p className="text-sm text-cosmic-text/60">New Traveler • Creator Path</p>
                  <p className="text-xs text-cosmic-gold mt-1">Shared strengths: Creative, Builder</p>
                </div>
              </div>
              <p className="text-sm text-cosmic-text/70 italic">
                "Hey! I just arrived too. Cassie said we'd make a great team. Want to start this journey together?"
              </p>
            </div>

            <div className="p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10 mb-6">
              <p className="text-xs text-cosmic-text/60 text-center">
                You'll share your first quest and create your first memory together
              </p>
            </div>

            <div className="flex justify-center gap-4">
              <button
                onClick={() => setStage('complete')}
                className="px-6 py-3 rounded-xl border-2 border-cosmic-gold/20 text-cosmic-text hover:border-cosmic-gold/40 transition-all"
              >
                Maybe Later
              </button>
              <button
                onClick={handleCompanionAccept}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-lg transition-all"
              >
                Accept Connection
              </button>
            </div>
          </motion.div>
        )}

        {/* Stage 6: Complete */}
        {stage === 'complete' && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="max-w-2xl w-full cosmic-card p-8 md:p-12 text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.5 }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center"
            >
              <Heart size={48} className="text-cosmic-space" />
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1 }}
              className="text-3xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent mb-4"
            >
              You Belong Here
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1.5 }}
              className="text-lg text-cosmic-text/80 mb-6"
            >
              Welcome to the kingdom, {userName}. Your journey has just begun.
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 2 }}
              className="p-6 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/20 mb-6"
            >
              <p className="text-sm text-cosmic-text/70 mb-2">Your first memory has been created:</p>
              <p className="text-cosmic-gold font-semibold">"The Day I Arrived"</p>
              <p className="text-xs text-cosmic-text/50 mt-2">This moment will be remembered forever</p>
            </motion.div>

            <motion.button
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 2.5 }}
              onClick={handleComplete}
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space font-semibold hover:shadow-lg transition-all"
            >
              Enter the Kingdom
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

</parameter>
<task_progress>
- [x] Complete comprehensive audit
- [x] Identify critical issues
- [x] Create action plan
- [x] Document human experience requirements
- [x] Create onboarding flow component
- [ ] Integrate onboarding into app
- [ ] Implement empty kingdom solution
- [ ] Implement authentication
- [ ] Remove mock data
- [ ] Implement security
- [ ] Implement testing
- [ ] Implement performance optimization
- [ ] Implement accessibility
- [ ] Run final audits
- [ ] Verify production readiness
</task_progress>
</write_to_file>