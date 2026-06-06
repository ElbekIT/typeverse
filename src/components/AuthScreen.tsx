/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ShieldAlert, Award, Globe, User, ArrowRight, LogIn } from 'lucide-react';
import { UserProfile } from '../types';
import { localStore, signInWithGoogle } from '../lib/firebase';

interface AuthScreenProps {
  onAuthSuccess: (user: UserProfile) => void;
}

const BUILT_IN_AVATARS = [
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150'
];

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [step, setStep] = useState<'signin' | 'username' | 'avatar' | 'country'>('signin');
  const [tempGoogleUser, setTempGoogleUser] = useState<{ uid: string; email: string; name: string; photoUrl: string } | null>(null);
  
  // Registration state
  const [username, setUsername] = useState('');
  const [avatarType, setAvatarType] = useState<'google' | 'built_in' | 'none'>('none');
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState('');
  const [country, setCountry] = useState<'Uzbekistan' | 'Kazakhstan' | 'Turkey' | 'Russia' | 'Other'>('Uzbekistan');
  const [usernameError, setUsernameError] = useState('');

  // Handle Google Login Integration
  const handleGoogleSignInClick = () => {
    signInWithGoogle().then((user) => {
      const email = user.email || '';
      const photoUrl = user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200';
      const name = user.displayName || 'Competitor';

      const googleUser = {
        uid: user.uid,
        email,
        name,
        photoUrl
      };

      setTempGoogleUser(googleUser);

      // Check if user with matching email already exists in local db
      const existing = localStore.getAllUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        localStore.setCurrentSessionUser(existing);
        onAuthSuccess(existing);
      } else {
        setStep('username');
      }
    }).catch((err) => {
      console.error("Google Auth process failed:", err);
    });
  };

  const handleUsernameNext = () => {
    setUsernameError('');
    const trimmed = username.trim();
    if (trimmed.length < 3 || trimmed.length > 20) {
      setUsernameError('Username must be between 3 and 20 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setUsernameError('Letters, numbers and underscores only.');
      return;
    }

    // Check availability
    const taken = localStore.getAllUsers().some(u => u.username.toLowerCase() === trimmed.toLowerCase());
    if (taken) {
      setUsernameError('This username is already taken.');
      return;
    }

    setStep('avatar');
  };

  const handleAvatarSelect = (type: 'google' | 'built_in' | 'none', url?: string) => {
    setAvatarType(type);
    if (type === 'google' && tempGoogleUser) {
      setSelectedAvatarUrl(tempGoogleUser.photoUrl);
    } else if (type === 'built_in' && url) {
      setSelectedAvatarUrl(url);
    } else {
      setSelectedAvatarUrl('https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200'); // default empty
    }
  };

  const handleCompleteRegistration = () => {
    if (!tempGoogleUser) return;

    const email = tempGoogleUser.email;
    const isOwner = email.toLowerCase() === "yuldashivagavharoy@gmail.com";

    const newUser: UserProfile = {
      uid: tempGoogleUser.uid,
      username: username.trim(),
      email: email,
      avatarUrl: selectedAvatarUrl,
      avatarType: avatarType,
      country: country,
      role: isOwner ? 'ROLE_OWNER' : 'ROLE_USER',
      createdAt: new Date().toISOString(),
      isBanned: false,
      warningCount: 0,
      warnings: [],
      xp: 0,
      level: 1,
      title: 'Beginner',
      bestWpm: 0,
      avgWpm: 0,
      bestAccuracy: 0,
      avgAccuracy: 0,
      totalTests: 0,
      totalWords: 0,
      totalCharacters: 0,
      totalTypingHours: 0,
      currentStreak: 1,
      maxStreak: 1,
      lastActiveDate: new Date().toDateString()
    };

    localStore.saveUser(newUser);
    localStore.setCurrentSessionUser(newUser);
    
    // Welcome message notification
    localStore.addNotification({
      id: 'welcome_' + Date.now(),
      recipientUid: newUser.uid,
      type: 'tournament_event',
      title: 'Xush kelibsiz / Welcome!',
      message: `Welcome to TYPEVERSE, ${newUser.username}! Test your limits, participate in battles, and represent ${newUser.country} in our global leaderboards!`,
      createdAt: new Date().toISOString(),
      read: false
    });

    onAuthSuccess(newUser);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background visual graphics */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.07),transparent_50%)]" />
      <div className="absolute inset-x-0 bottom-0 h-80 bg-[radial-gradient(ellipse_at_bottom,rgba(99,102,241,0.05),transparent_60%)]" />

      <div className="w-full max-w-md bg-slate-900 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-xl relative z-10 shadow-2xl">
        {/* Branding header */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-mono font-black text-slate-950 text-2xl tracking-tighter mb-3 shadow-lg shadow-emerald-500/20">
            TV
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent font-sans">
            TYPEVERSE
          </h1>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-mono">
            Next-Gen Typing Platform
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'signin' && (
            <motion.div
              id="step-signin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <h2 className="text-xl font-bold">Unleash Your Typing Speed</h2>
                <p className="text-sm text-slate-400">
                  Compete with typists in Uzbekistan and worldwide. Zero latency, rich telemetry and anti-cheat tracking.
                </p>
              </div>

              <button
                id="btn-google-auth"
                onClick={handleGoogleSignInClick}
                className="w-full py-3.5 px-4 bg-white hover:bg-slate-50 text-slate-900 font-semibold rounded-xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-md shadow-white/5"
              >
                {/* Simulated colorful Google Icon */}
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5.04c1.61 0 3.06.55 4.2 1.64l3.15-3.15C17.45 1.68 14.94 1 12 1 7.35 1 3.42 3.68 1.54 7.59l3.77 2.92C6.18 7.35 8.84 5.04 12 5.04z" />
                  <path fill="#4285F4" d="M23.45 12.27c0-.82-.07-1.61-.21-2.38H12v4.51h6.43c-.28 1.46-1.1 2.69-2.33 3.51l3.63 2.81c2.12-1.95 3.35-4.83 3.35-8.48z" />
                  <path fill="#FBBC05" d="M5.31 10.51c-.24-.71-.38-1.47-.38-2.26s.14-1.55.38-2.26L1.54 7.07C.56 9.05 0 11.24 0 13.5s.56 4.45 1.54 6.43l3.77-2.92c-.24-.71-.38-1.47-.38-2.26s.14-1.55.38-2.26z" />
                  <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.63-2.81c-1.1.74-2.5 1.18-4.33 1.18-3.16 0-5.82-2.31-6.78-5.46L1.54 15.92C3.42 19.82 7.35 23 12 23z" />
                </svg>
                Sign in with Google
              </button>

              <div className="flex items-center gap-2 justify-center text-[10px] text-slate-500 font-mono select-none">
                <LogIn className="h-3.5 w-3.5 text-emerald-400" />
                PERSISTENT ENCRYPTED SECURE AUTH
              </div>
            </motion.div>
          )}

          {step === 'username' && (
            <motion.div
              id="step-username"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div className="space-y-1">
                <span className="text-xs uppercase font-mono tracking-wider text-emerald-400">Step 1 of 3</span>
                <h2 className="text-xl font-bold">Pick your username</h2>
                <p className="text-xs text-slate-400">This will be your unique handle on the leaderboards.</p>
              </div>

              <div className="space-y-2">
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-500" />
                  <input
                    id="input-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value.replace(/\s+/g, ''));
                      setUsernameError('');
                    }}
                    placeholder="Enter username"
                    className="w-full pl-11 pr-4 py-3 bg-slate-800/80 border border-slate-700 focus:border-emerald-500 rounded-xl outline-none text-slate-100 placeholder-slate-500 transition-colors"
                  />
                </div>
                {usernameError && (
                  <p className="text-xs text-rose-400 flex items-center gap-1.5 font-sans">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {usernameError}
                  </p>
                )}
              </div>

              <button
                id="btn-username-next"
                onClick={handleUsernameNext}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {step === 'avatar' && (
            <motion.div
              id="step-avatar"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div className="space-y-1">
                <span className="text-xs uppercase font-mono tracking-wider text-emerald-400">Step 2 of 3</span>
                <h2 className="text-xl font-bold">Choose profile picture</h2>
                <p className="text-xs text-slate-400">Adding a profile picture is optional.</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  id="btn-avatar-google"
                  onClick={() => handleAvatarSelect('google')}
                  className={`p-3 relative rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all ${
                    avatarType === 'google'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-400'
                  }`}
                >
                  <img
                    src={tempGoogleUser?.photoUrl}
                    alt="Google"
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full bg-slate-800 object-cover"
                  />
                  <span className="text-[10px] font-medium font-sans">Google photo</span>
                  {avatarType === 'google' && <Check className="absolute top-2 right-2 h-3 w-3 text-emerald-400" />}
                </button>

                <button
                  id="btn-avatar-skip"
                  onClick={() => handleAvatarSelect('none')}
                  className={`p-3 relative rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all ${
                    avatarType === 'none'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                      : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-mono text-sm">
                    Skip
                  </div>
                  <span className="text-[10px] font-medium font-sans">No photo</span>
                  {avatarType === 'none' && <Check className="absolute top-2 right-2 h-3 w-3 text-emerald-400" />}
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs text-slate-400 font-semibold mb-1">Built-in avatars:</p>
                <div className="grid grid-cols-6 gap-2">
                  {BUILT_IN_AVATARS.map((url, index) => (
                    <button
                      key={index}
                      id={`btn-avatar-${index}`}
                      onClick={() => handleAvatarSelect('built_in', url)}
                      className={`relative p-0.5 rounded-full border transition-all ${
                        avatarType === 'built_in' && selectedAvatarUrl === url
                          ? 'border-emerald-500 scale-105'
                          : 'border-transparent hover:border-slate-700'
                      }`}
                    >
                      <img src={url} alt={`Avatar ${index}`} className="h-12 w-12 rounded-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                id="btn-avatar-next"
                onClick={() => setStep('country')}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {step === 'country' && (
            <motion.div
              id="step-country"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div className="space-y-1">
                <span className="text-xs uppercase font-mono tracking-wider text-emerald-400">Step 3 of 3</span>
                <h2 className="text-xl font-bold">Select country</h2>
                <p className="text-xs text-slate-400">Represent your nation on local leaderboards.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'Uzbekistan', label: 'Uzbekistan', flag: '🇺🇿' },
                  { value: 'Kazakhstan', label: 'Kazakhstan', flag: '🇰🇿' },
                  { value: 'Turkey', label: 'Turkey', flag: '🇹🇷' },
                  { value: 'Russia', label: 'Russia', flag: '🇷🇺' },
                  { value: 'Other', label: 'Other', flag: '🌐' }
                ].map((item) => (
                  <button
                    key={item.value}
                    id={`btn-country-${item.value.toLowerCase()}`}
                    onClick={() => setCountry(item.value as any)}
                    className={`py-3 px-4 rounded-xl border flex items-center gap-3 transition-all ${
                      country === item.value
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="text-xl">{item.flag}</span>
                    <span className="text-xs font-semibold">{item.label}</span>
                  </button>
                ))}
              </div>

              <button
                id="btn-register-complete"
                onClick={handleCompleteRegistration}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/10"
              >
                Complete Registration
                <Check className="h-5 w-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
