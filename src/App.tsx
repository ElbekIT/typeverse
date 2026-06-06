import React, { useState, useEffect } from 'react';
import { db, auth, googleProvider, doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, where, getDocs, signInWithPopup, signOut, OperationType, handleFirestoreError, addDoc } from './firebase';
import { UserStats, Theme, CaretStyle, Language, ReplayAction, UserNotification, TypingRecord, ReportItem } from './types';
import TypingArea from './components/TypingArea';
import BattleArea from './components/BattleArea';
import Leaderboards from './components/Leaderboards';
import RecordsHub from './components/RecordsHub';
import Profile from './components/Profile';
import OwnerDashboard from './components/OwnerDashboard';
import NotificationsHub from './components/NotificationsHub';
import SettingsPage from './components/SettingsPage';
import { Sparkles, Trophy, User as UserIcon, Keyboard, Users, ShieldAlert, Award, Sliders, LogOut } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Registration modal states
  const [needsReg, setNeedsReg] = useState(false);
  const [regUsername, setRegUsername] = useState('');
  const [regCountry, setRegCountry] = useState<'Uzbekistan' | 'Kazakhstan' | 'Turkey' | 'Russia' | 'Global'>('Uzbekistan');
  const [regError, setRegError] = useState('');

  // Routing and menus navigation states
  const [currentTab, setCurrentTab] = useState<'typing' | 'battle' | 'leaderboards' | 'records' | 'settings' | 'owner' | 'profile'>('typing');
  const [profileViewTarget, setProfileViewTarget] = useState<string>('');

  // Monitor Google user identity
  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (authUserData) => {
      if (authUserData) {
        setUser(authUserData);
        // Find if profile statistics exist inside Firestore
        try {
          const docRef = doc(db, 'users', authUserData.uid);
          const snap = await getDoc(docRef);

          if (snap.exists()) {
            setProfile(snap.data() as UserStats);
            setNeedsReg(false);
          } else {
            // Need custom profile setup
            setNeedsReg(true);
          }
        } catch (e) {
          console.warn("Error looking up profile documentation", e);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // Monitor URL profile hash routing link triggers, e.g. #/u/username
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/u/')) {
        const target = decodeURIComponent(hash.slice(4));
        if (target) {
          setProfileViewTarget(target);
          setCurrentTab('profile');
        }
      }
    };

    window.addEventListener('hashchange', checkHash);
    checkHash(); // run first cycle load check
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error("Google authentication process error during popup execution", e);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Sign out failure", e);
    }
  };

  // Create user profile
  const handleRegisterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (regUsername.trim().length < 3) {
      setRegError('Username must contain at least 3 characters.');
      return;
    }

    if (!regUsername.match('^[a-zA-Z0-9_\\-]+$')) {
      setRegError('Username can only contain alphanumeric characters, underscores, and dashes.');
      return;
    }

    try {
      // Confirm username uniqueness first
      const q = query(collection(db, 'users'), where('username', '==', regUsername.trim()));
      const snap = await getDocs(q);

      if (!snap.empty) {
        setRegError('Username is already claimed by another typist.');
        return;
      }

      // Create new profile record
      const newProfile: UserStats = {
        uid: user.uid,
        username: regUsername.trim(),
        email: user.email || '',
        country: regCountry,
        level: 1,
        xp: 0,
        streak: 1,
        lastActive: new Date().toISOString(),
        gamesPlayed: 0,
        avgWpm: 0,
        bestWpm: 0,
        isBanned: false,
        warnings: [],
        createdAt: new Date().toISOString(),
        theme: Theme.CARBON,
        caretStyle: CaretStyle.LINE,
        fontSize: 'md',
        soundEnabled: true,
        language: Language.ENGLISH,
        keyboardHeatmap: { mostUsedKeys: {}, mostMistypedKeys: {} },
        activityLog: {}
      };

      await setDoc(doc(db, 'users', user.uid), newProfile);
      setProfile(newProfile);
      setNeedsReg(false);
    } catch (e) {
      setRegError('Failed to persist profile configuration on Database.');
      handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  // Complete Typing test stats recalculation triggers
  const handleFinishTypingTest = async (wpm: number, accuracy: number, replay: ReplayAction[], antiCheatFlagged: boolean, flagReason?: string) => {
    if (!profile) return;

    // Dispatches Anti-Cheat incident records directly to Database if flagged
    if (antiCheatFlagged) {
      console.warn("Anti cheat systems flagged session write:", flagReason);
      const reportId = `autora_${Date.now()}`;
      await setDoc(doc(db, 'reports', reportId), {
        reportId,
        reporterId: 'system_anticheat',
        reporterUsername: 'Typeverse Anti-Cheat Shield',
        reportedId: profile.uid,
        reportedUsername: profile.username,
        type: 'cheating',
        reason: `${flagReason || 'Irregular uniform millisecond typing lag records.'} (WPM speed peak: ${wpm})`,
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      // Send warnings directly to profile warning list
      const updatedWarnings = [...(profile.warnings || []), `Typeverse Shield flagged typing test speed peak: ${wpm} WPM on suspicious rhythm intervals.`];
      await updateDoc(doc(db, 'users', profile.uid), {
        warnings: updatedWarnings
      });

      // Send notifications directly to viewer Alerts desk
      const notifId = `not_${Date.now()}`;
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: profile.uid,
        senderId: 'system_security',
        senderName: 'Security Desk',
        type: 'warning',
        status: 'unread',
        createdAt: new Date().toISOString()
      });

      alert(`Session flagged by Typeverse Anti-Cheat Shield. Logs dispatch complete.`);
      return;
    }

    // Standard high accuracy gains updates
    const currentGainsXp = Math.round(wpm * 10);
    const newXpTotal = (profile.xp || 0) + currentGainsXp;
    // Every 1000 XP is a Level
    const newLevel = Math.floor(newXpTotal / 1000) + 1;
    const gainedLevelUps = newLevel > (profile.level || 1);

    const matchHistoryCount = (profile.gamesPlayed || 0) + 1;
    const computedAvgWpm = Math.round((((profile.avgWpm || 0) * (profile.gamesPlayed || 0)) + wpm) / matchHistoryCount);
    const resolvedBestWpm = Math.max(profile.bestWpm || 0, wpm);

    // Dynamic keyboard and activity heatmap calculation
    const currentUsedKeys = { ...(profile.keyboardHeatmap?.mostUsedKeys || {}) };
    const currentMistypedKeys = { ...(profile.keyboardHeatmap?.mostMistypedKeys || {}) };

    replay.forEach((act) => {
      if (act.char && act.char.length === 1) {
        const c = act.char.toLowerCase();
        if (act.type === 'correct') {
          currentUsedKeys[c] = (currentUsedKeys[c] || 0) + 1;
        } else if (act.type === 'error') {
          currentMistypedKeys[c] = (currentMistypedKeys[c] || 0) + 1;
        }
      }
    });

    const todayDateStr = new Date().toISOString().split('T')[0];
    const currentActivityLog = { ...(profile.activityLog || {}) };
    currentActivityLog[todayDateStr] = (currentActivityLog[todayDateStr] || 0) + 1;

    // Evaluate calendar streak
    let newStreak = profile.streak || 1;
    const lastActiveDate = profile.lastActive ? profile.lastActive.split('T')[0] : '';
    if (lastActiveDate && lastActiveDate !== todayDateStr) {
      const lastDate = new Date(profile.lastActive);
      const diffTime = Math.abs(new Date(todayDateStr).getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        newStreak += 1;
      } else if (diffDays > 1) {
        newStreak = 1; // broken streak
      }
    }

    const updatedProfile: Partial<UserStats> = {
      xp: newXpTotal,
      level: newLevel,
      gamesPlayed: matchHistoryCount,
      avgWpm: computedAvgWpm,
      bestWpm: resolvedBestWpm,
      streak: newStreak,
      lastActive: new Date().toISOString(),
      keyboardHeatmap: {
        mostUsedKeys: currentUsedKeys,
        mostMistypedKeys: currentMistypedKeys
      },
      activityLog: currentActivityLog
    };

    try {
      // 1. Update Profile Stats
      await updateDoc(doc(db, 'users', profile.uid), updatedProfile);
      setProfile((prev) => prev ? { ...prev, ...updatedProfile } : null);

      // 2. Submit record to High Scores database
      const recordId = `rec_${Date.now()}_${profile.uid.slice(0, 4)}`;
      const payload: TypingRecord = {
        recordId,
        userId: profile.uid,
        username: profile.username,
        wpm,
        accuracy,
        duration: 15, // standard duration representation
        country: profile.country,
        createdAt: new Date().toISOString(),
        replayData: replay.slice(0, 500) // keep first 500 keystrokes arrays compact
      };

      await setDoc(doc(db, 'records', recordId), payload);

      // Dispatch Achievement alert notification if milestone achieved
      if (gainedLevelUps) {
        const achId = `achnot_${Date.now()}`;
        await setDoc(doc(db, 'notifications', achId), {
          notificationId: achId,
          recipientId: profile.uid,
          senderId: 'system_milestones',
          senderName: 'Academy Master',
          type: 'achievement',
          status: 'unread',
          createdAt: new Date().toISOString()
        });
      }
    } catch (e) {
      console.error('Error saving typing records', e);
    }
  };

  // Sync settings profile modifications
  const handleUpdateSettings = async (updates: Partial<UserStats>) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), updates);
      setProfile((prev) => prev ? { ...prev, ...updates } : null);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  // Helper trigger notifications dispatching
  const handleSendRealtimeNotification = async (notif: Partial<UserNotification>) => {
    const notificationId = `not_${Date.now()}`;
    const payload: UserNotification = {
      notificationId,
      recipientId: notif.recipientId || '',
      senderId: notif.senderId || '',
      senderName: notif.senderName || '',
      type: notif.type || 'friend_request',
      relatedId: notif.relatedId || '',
      status: 'unread',
      createdAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'notifications', notificationId), payload);
    } catch (e) {
      console.warn("Dispatched notification database write failure", e);
    }
  };

  const handleViewProfileFromFeed = (username: string) => {
    setProfileViewTarget(username);
    setCurrentTab('profile');
    window.location.hash = `#/u/${username}`;
  };

  // Theme layout styling maps helper
  const getThemeContainerClass = () => {
    const currentTheme = profile?.theme || Theme.CARBON;
    if (currentTheme === Theme.CYBERPUNK) return 'bg-[#150d00] text-[#ead123] font-mono selection:bg-[#ead123] selection:text-black';
    if (currentTheme === Theme.NORD) return 'bg-[#2b303c] text-[#d8dee9] selection:bg-[#434c5e]';
    if (currentTheme === Theme.SERIKA_DARK) return 'bg-[#242526] text-[#d1d0c5] selection:bg-[#e2b714]/30';
    if (currentTheme === Theme.MOUSTACHE) return 'bg-[#1f1e1c] text-[#e0cfb1] selection:bg-[#525048]';
    return 'bg-[#0f0f10] text-[#e4e4e7] selection:bg-emerald-500/20'; // default carbon slate
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f0f10] text-[#e4e4e7] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <span className="font-mono text-xs text-gray-500">Establishing secure connection...</span>
      </div>
    );
  }

  // Visual Banned block screen protection
  if (profile?.isBanned) {
    return (
      <div className="min-h-screen bg-rose-950/20 text-[#e4e4e7] flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="w-14 h-14 text-rose-500 mb-4 animate-bounce" />
        <h1 className="text-xl font-extrabold text-rose-200">TYPEVERSE Profile Blocked</h1>
        <p className="text-xs text-rose-400 mt-2.5 max-w-sm">
          This account has been flagged and suspended for cheating violations, macros behavior emulators, or harassment logs.
        </p>

        <button
          onClick={handleLogout}
          className="mt-8 font-semibold bg-rose-900/50 hover:bg-rose-900 text-white text-xs px-5 py-2.5 rounded-xl transition"
        >
          Sign Out of Account
        </button>
      </div>
    );
  }

  // Landing Unauthenticated screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0d0d0e] text-[#e4e4e7] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="max-w-md w-full space-y-8 bg-black/40 border border-neutral-900 rounded-2xl p-8 md:p-10 shadow-2xl">
          <div className="space-y-3">
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/35 rounded-2xl flex items-center justify-center text-emerald-400 mx-auto">
              <Keyboard className="w-7 h-7" />
            </div>
            <h1 className="text-3xl font-black font-display text-neutral-100 tracking-tight">TYPEVERSE</h1>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              A supreme durational keyboard writing arena with real-time multiplayer duels and active anti-cheat metrics.
            </p>
          </div>

          <button
            id="google-signin-btn"
            onClick={handleLogin}
            className="w-full bg-[#e4e4e7] hover:bg-white text-black font-black text-xs py-3.5 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 fill-emerald-500 text-emerald-500" />
            <span>CONNECT WITH GOOGLE</span>
          </button>

          <p className="text-[10px] text-gray-600">
            Secure enterprise databases. Direct identity synchronization.
          </p>
        </div>
      </div>
    );
  }

  // Registration profile details complete modal screen
  if (needsReg) {
    return (
      <div className="min-h-screen bg-[#0d0d0e] text-[#e4e4e7] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-black/40 border border-neutral-900 rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="text-left space-y-1">
            <h2 className="text-xl font-bold text-neutral-200">Register Typist Profile</h2>
            <p className="text-xs text-gray-500">Pick a unique identifier to claim global high score ranks.</p>
          </div>

          {regError && (
            <div className="bg-rose-955/20 border border-rose-900/30 text-rose-400 text-xs px-3.5 py-2 rounded-lg text-left">
              ⚠️ {regError}
            </div>
          )}

          <form onSubmit={handleRegisterProfile} className="space-y-4 text-left">
            <div>
              <label className="text-xs text-neutral-400 block mb-1">Username Handle</label>
              <input
                id="reg-username-input"
                type="text"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="e.g. sherzod_type, elbek_coder"
                className="w-full bg-neutral-900 border border-neutral-800 focus:border-emerald-500 text-neutral-100 rounded-xl p-3 outline-none transition text-xs font-semibold"
                required
              />
            </div>

            <div>
              <label className="text-xs text-neutral-400 block mb-1">Geopolitical Region</label>
              <select
                id="reg-country-select"
                value={regCountry}
                onChange={(e: any) => setRegCountry(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 text-neutral-100 rounded-xl p-3 outline-none text-xs font-semibold"
              >
                <option value="Uzbekistan">Uzbekistan</option>
                <option value="Kazakhstan">Kazakhstan</option>
                <option value="Turkey">Turkey</option>
                <option value="Russia">Russia</option>
                <option value="Global">Global Region</option>
              </select>
            </div>

            <button
              id="reg-complete-btn"
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 rounded-xl transition text-xs shadow-md cursor-pointer"
            >
              Initialize Profile Record
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Dashboard admin state verification helper
  const isAdminSession = profile?.email === 'yuldashivagavharoy@gmail.com' || user?.email === 'yuldashivagavharoy@gmail.com';

  return (
    <div className={`min-h-screen ${getThemeContainerClass()} flex flex-col transition-colors duration-300 font-sans`}>
      {/* Top Application Header bar */}
      <header className="border-b border-neutral-900/80 bg-black/20 backdrop-blur sticky top-0 z-40 px-4 md:px-8 py-3.5 flex justify-between items-center gap-6">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentTab('typing')}>
            <div className="w-8 h-8 bg-emerald-500/10 border border-emerald-500/40 rounded-lg flex items-center justify-center text-emerald-400 font-bold">
              <Keyboard className="w-4.5 h-4.5" />
            </div>
            <span className="font-bold text-neutral-100 font-display tracking-tight text-sm">TYPEVERSE</span>
          </div>

          {/* Menus Nav navigation tabs */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs">
            {[
              { id: 'typing', label: 'Typing Test', icon: Keyboard },
              { id: 'battle', label: 'Duel Arena', icon: Users },
              { id: 'leaderboards', label: 'Championships', icon: Trophy },
              { id: 'records', label: 'High Scores', icon: Award },
              { id: 'settings', label: 'Customize', icon: Sliders }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  id={`nav-tab-${tab.id}`}
                  key={tab.id}
                  onClick={() => {
                    setCurrentTab(tab.id as any);
                    if (tab.id === 'profile') setProfileViewTarget('');
                  }}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition cursor-pointer ${
                    currentTab === tab.id
                      ? 'bg-neutral-900 text-white border border-neutral-800'
                      : 'text-gray-500 hover:text-neutral-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            {/* Admin trigger panel */}
            {isAdminSession && (
              <button
                id="nav-tab-owner"
                onClick={() => setCurrentTab('owner')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-rose-400 transition cursor-pointer ${
                  currentTab === 'owner' ? 'bg-neutral-900 text-rose-300 border border-neutral-800/80' : 'hover:text-rose-300'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Executive Panel</span>
              </button>
            )}
          </nav>
        </div>

        {/* Right side connection alert badges, profiles widgets, and alerts */}
        {profile && (
          <div className="flex items-center gap-4">
            {/* Realtime Action alerts bell */}
            <NotificationsHub currentUser={profile} onViewProfile={handleViewProfileFromFeed} />

            {/* Profile trigger widget wrapper */}
            <div
              className={`flex items-center gap-2.5 p-1 px-2.5 rounded-xl border border-neutral-850 bg-black/20 cursor-pointer hover:border-neutral-700 transition ${
                currentTab === 'profile' && !profileViewTarget ? 'border-neutral-450' : ''
              }`}
              onClick={() => {
                setProfileViewTarget('');
                setCurrentTab('profile');
              }}
            >
              <div className="w-6.5 h-6.5 rounded-full bg-emerald-950/40 flex items-center justify-center text-emerald-400 text-xs font-bold border border-emerald-900/50">
                Lvl {profile.level}
              </div>
              <div className="text-left hidden sm:block">
                <span className="text-xs font-bold block text-neutral-150 leading-none">{profile.username}</span>
                <span className="text-[9px] text-emerald-500 font-mono mt-0.5 block">{profile.xp} XP</span>
              </div>
            </div>

            {/* Log out trigger link */}
            <button
              onClick={handleLogout}
              className="p-2 ml-1 cursor-pointer text-gray-500 hover:text-white hover:bg-neutral-900 rounded-xl transition"
              title="Disengage Connection"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </header>

      {/* Main viewport canvas layout scroll container */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-8 animate-fadeIn">
        {currentTab === 'typing' && profile && (
          <div className="space-y-8">
            <TypingArea
              theme={profile.theme || Theme.CARBON}
              caretStyle={profile.caretStyle || CaretStyle.LINE}
              fontSize={profile.fontSize || 'md'}
              soundEnabled={profile.soundEnabled ?? true}
              language={profile.language || Language.ENGLISH}
              onFinish={handleFinishTypingTest}
            />

            {/* High scoring records hub quick reference link widgets */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                onClick={() => setCurrentTab('leaderboards')}
                className="bg-black/30 border border-neutral-850 hover:border-neutral-700 p-5 rounded-xl transition cursor-pointer flex justify-between items-center group"
              >
                <div>
                  <h4 className="font-bold text-neutral-200 text-sm">Championship Ranks</h4>
                  <p className="text-[11px] text-gray-500 mt-1">Select from Uzbekistan, Turkey, Kazakhstan spatial filters.</p>
                </div>
                <Trophy className="w-6 h-6 text-amber-500 transition group-hover:scale-110" />
              </div>

              <div
                onClick={() => {
                  setProfileViewTarget('');
                  setCurrentTab('profile');
                }}
                className="bg-black/30 border border-neutral-850 hover:border-neutral-700 p-5 rounded-xl transition cursor-pointer flex justify-between items-center group"
              >
                <div>
                  <h4 className="font-bold text-neutral-200 text-sm">Personal Tactile Metrics</h4>
                  <p className="text-[11px] text-gray-500 mt-1">Examine keyboard mistypes arrays and activity streak layouts.</p>
                </div>
                <UserIcon className="w-6 h-6 text-emerald-500 transition group-hover:scale-110" />
              </div>
            </div>
          </div>
        )}

        {currentTab === 'battle' && profile && (
          <BattleArea currentUser={profile} onFinishBattle={handleFinishTypingTest} />
        )}

        {currentTab === 'leaderboards' && (
          <Leaderboards />
        )}

        {currentTab === 'records' && (
          <RecordsHub />
        )}

        {currentTab === 'profile' && profile && (
          <Profile
            currentUser={profile}
            targetUsername={profileViewTarget || undefined}
            onNavigateHome={() => setCurrentTab('typing')}
            onSendNotification={handleSendRealtimeNotification}
          />
        )}

        {currentTab === 'settings' && profile && (
          <SettingsPage currentUser={profile} onUpdateSettings={handleUpdateSettings} />
        )}

        {currentTab === 'owner' && isAdminSession && (
          <OwnerDashboard />
        )}
      </main>

      {/* Humble Footer info credit lines */}
      <footer className="border-t border-neutral-900/60 py-5 text-center text-[11px] text-gray-550 select-none bg-black/10 mt-auto">
        <p className="font-sans">Developed in Google AI Studio Workspace • elbekcode © 2026</p>
      </footer>
    </div>
  );
}
