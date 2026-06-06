/**
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError
} from './firebase';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  onSnapshot,
  getDocs,
  query,
  where,
  limit,
  orderBy,
  addDoc,
  deleteDoc
} from 'firebase/firestore';
import {
  UserProfile,
  TypingTest,
  Friend,
  FriendRequest,
  RoomBattle,
  AppNotification,
  UserReport,
  AntiCheatLog,
  ModeratorWarning,
  ModeratorBan,
  PlatformSettings,
  Tournament,
  PersonalGoal,
  OperationType,
  PlayerProgress
} from './types';
import { TypingArea } from './components/typing/TypingArea';
import { RoomBattleView } from './components/typing/RoomBattle';
import { UserProfileView } from './components/profile/UserProfile';
import { LeaderboardArea } from './components/leaderboard/LeaderboardArea';
import { FriendSystem } from './components/friends/FriendSystem';
import { SettingsArea, THEME_PRESETS } from './components/settings/SettingsArea';
import { OwnerPanel } from './components/owner/OwnerPanel';
import { checkNewAchievementsAndBadges } from './utils/achievements';
import { Swords, Trophy, Users, Shield, User, Settings as GearIcon, LogOut, Sparkles, AlertTriangle, ShieldCheck, Zap } from 'lucide-react';

const LEVEL_GROUPS = ["Beginner", "Intermediate", "Advanced", "Expert"];

const BUILT_IN_AVATARS = ["👤", "🦊", "🐉", "🐱", "⚔️", "🤖", "🚀", "⚡"];

const COUNTRIES = ["Uzbekistan", "Kazakhstan", "Turkey", "Russia", "Other"];

const DEFAULT_SETTINGS: PlatformSettings = {
  theme: 'carbon',
  fontFamily: 'font-sans',
  fontSize: 'text-base',
  soundEffects: true,
  caretStyle: 'smooth-line',
  language: 'en'
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // New Registration fields
  const [showRegForm, setShowRegForm] = useState(false);
  const [regUsername, setRegUsername] = useState('');
  const [regAvatar, setRegAvatar] = useState('👤');
  const [regCountry, setRegCountry] = useState('Uzbekistan');
  const [regError, setRegError] = useState('');

  // Primary navigation tabs
  const [activeTab, setActiveTab] = useState<'home' | 'battles' | 'leaderboards' | 'friends' | 'profile' | 'settings' | 'owner'>('home');
  const [selectedProfileUser, setSelectedProfileUser] = useState<UserProfile | null>(null);

  // Core typing selections
  const [typingMode, setTypingMode] = useState<'time' | 'words'>('time');
  const [typingValue, setTypingValue] = useState('30'); // Default 30s

  // Live database collections state
  const [tests, setTests] = useState<TypingTest[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [battles, setBattles] = useState<RoomBattle[]>([]);
  const [activeRoom, setActiveRoom] = useState<RoomBattle | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [cheatLogs, setCheatLogs] = useState<AntiCheatLog[]>([]);
  const [warnings, setWarnings] = useState<ModeratorWarning[]>([]);
  const [bans, setBans] = useState<ModeratorBan[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [goals, setGoals] = useState<PersonalGoal[]>([]);

  // Platform environment state
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Settings
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);

  // Initialize and persist User Session hooks
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Look up registered document
        const userRef = doc(db, 'users', u.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const profileData = userSnap.data() as UserProfile;
          // Check ban status immediately
          if (profileData.status === 'banned') {
            alert("This account is restricted for violations of typing integrity rules.");
            setProfile(profileData);
            setLoading(false);
            return;
          }
          setProfile(profileData);
          setShowRegForm(false);
          syncUserCollections(u.uid);
        } else {
          // Unregistered Google Node
          setShowRegForm(true);
        }
      } else {
        setProfile(null);
        setShowRegForm(false);
      }
      setLoading(false);
    });

    // Global settings sync checks
    const unsubMain = onSnapshot(doc(db, 'settings', 'maintenance'), (docSnap) => {
      if (docSnap.exists()) {
        setMaintenanceMode(docSnap.data().active || false);
      }
    });

    return () => {
      unsubAuth();
      unsubMain();
    };
  }, []);

  // Synchronous listeners for Firestore updates
  const syncUserCollections = (uid: string) => {
    // 1. Tests Completed Query
    const testsRef = collection(db, 'tests');
    const testsQuery = query(testsRef, where('uid', '==', uid), orderBy('createdAt', 'desc'), limit(50));
    onSnapshot(testsQuery, (snap) => {
      const records: TypingTest[] = [];
      snap.forEach((d) => {
        records.push({ id: d.id, ...d.data() } as TypingTest);
      });
      setTests(records);
    });

    // 2. Friend relation correlation lists
    onSnapshot(collection(db, 'friends'), (snap) => {
      const list: Friend[] = [];
      snap.forEach((d) => {
        const item = d.data();
        if (item.userId === uid || item.friendId === uid) {
          list.push({ id: d.id, ...item } as Friend);
        }
      });
      setFriends(list);
    });

    // 3. Friend requests lists
    onSnapshot(collection(db, 'friend_requests'), (snap) => {
      const list: FriendRequest[] = [];
      snap.forEach((d) => {
        const item = d.data();
        if ((item.senderId === uid || item.receiverId === uid) && item.status === 'pending') {
          list.push({ id: d.id, ...item } as FriendRequest);
        }
      });
      setPendingRequests(list);
    });

    // 4. Match battles rooms
    onSnapshot(collection(db, 'rooms'), (snap) => {
      const list: RoomBattle[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as RoomBattle);
      });
      setBattles(list);

      // Synced Active Room tracker
      if (activeRoom) {
        const live = list.find((r) => r.id === activeRoom.id);
        setActiveRoom(live || null);
      }
    });

    // 5. Notifications channel
    onSnapshot(collection(db, 'notifications'), (snap) => {
      const list: AppNotification[] = [];
      snap.forEach((d) => {
        const item = d.data();
        if (item.uid === uid) {
          list.push({ id: d.id, ...item } as AppNotification);
        }
      });
      setNotifications(list);
    });

    // 6. Pull Global Users profiles to feed Leaderboards & Admin Search
    onSnapshot(collection(db, 'users'), (snap) => {
      const list: UserProfile[] = [];
      snap.forEach((d) => {
        list.push(d.data() as UserProfile);
      });
      setAllUsers(list);
    });

    // 7. Mod administrative listings (Locked strictly behind Owner Auth)
    if (user?.email === 'yuldashivagavharoy@gmail.com') {
      onSnapshot(collection(db, 'reports'), (snap) => {
        const list: UserReport[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as UserReport));
        setReports(list);
      });

      onSnapshot(collection(db, 'anti_cheat_logs'), (snap) => {
        const list: AntiCheatLog[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as AntiCheatLog));
        setCheatLogs(list.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      });

      onSnapshot(collection(db, 'warnings'), (snap) => {
        const list: ModeratorWarning[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ModeratorWarning));
        setWarnings(list);
      });

      onSnapshot(collection(db, 'bans'), (snap) => {
        const list: ModeratorBan[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ModeratorBan));
        setBans(list);
      });
    }

    onSnapshot(collection(db, 'tournaments'), (snap) => {
      const list: Tournament[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() } as Tournament));
      setTournaments(list);
    });
  };

  // Login handler
  const handleLogin = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      alert(`Google Login Failure: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Sign out handler
  const handleLogout = async () => {
    await signOut(auth);
    setProfile(null);
    setUser(null);
    setActiveRoom(null);
  };

  // Handle user submit registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    const targetUsr = regUsername.toLowerCase().trim();

    if (!targetUsr || targetUsr.length < 3) {
      setRegError("Username must contains 3 or more letters.");
      return;
    }

    try {
      setLoading(true);
      // Double check uniqueness validation in standard user documents
      const usersRef = collection(db, 'users');
      const qCheck = query(usersRef, where('username', '==', targetUsr));
      const qSnap = await getDocs(qCheck);

      if (!qSnap.empty) {
        setRegError("This username is already taken. Try choosing a distinct moniker!");
        return;
      }

      // Automatically declare Owner rights based on direct mail rules matching specifications
      const isOwnerMail = user?.email === 'yuldashivagavharoy@gmail.com';

      const freshProfile: UserProfile = {
        uid: user.uid,
        username: targetUsr,
        email: user.email,
        avatar: regAvatar === 'skip' ? user.photoURL || '' : regAvatar,
        banner: 'from-slate-900 via-purple-950 to-indigo-950',
        country: regCountry,
        joinedAt: new Date().toISOString(),
        xp: 0,
        level: 1,
        levelName: 'Beginner',
        role: isOwnerMail ? 'ROLE_OWNER' : 'ROLE_USER',
        status: 'active',
        activeTitle: 'Beginner',
        unlockedTitles: ['Beginner'],
        unlockedBadges: [],
        unlockedAchievements: [],
        currentStreak: 1,
        maxStreak: 1,
        lastActiveAt: new Date().toISOString(),
        bestWpm: 0,
        avgWpm: 0,
        bestAccuracy: 0,
        avgAccuracy: 0,
        totalTests: 0,
        totalWords: 0,
        totalCharacters: 0,
        totalTypingSeconds: 0
      };

      await setDoc(doc(db, 'users', user.uid), freshProfile);
      setProfile(freshProfile);
      setShowRegForm(false);
      syncUserCollections(user.uid);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, 'users');
    } finally {
      setLoading(false);
    }
  };

  // Completing typing test actions
  const handleTestComplete = async (testData: Omit<TypingTest, 'id' | 'uid' | 'username'>, isCheat: boolean, cheatReport: string) => {
    if (!profile) return;

    // Check offline bans
    if (profile.status === 'banned') return;

    try {
      if (isCheat) {
        // Log to anti_cheat collection immediately
        const cheatRef = doc(collection(db, 'anti_cheat_logs'));
        await setDoc(cheatRef, {
          id: cheatRef.id,
          uid: profile.uid,
          username: profile.username,
          metric: "Timing pattern anomalies",
          wpm: testData.wpm,
          rawWpm: testData.rawWpm,
          accuracy: testData.accuracy,
          actionTaken: 'warn',
          logs: cheatReport,
          createdAt: new Date().toISOString()
        });

        // Warn/ban penalty systems depending on records
        alert("Integrity Flag Triggered: A potential macro typing bot behavior was flagged. This test result was discarded from achievements.");
        return;
      }

      // Standard test logging
      const testDocRef = doc(collection(db, 'tests'));
      const completeTest: TypingTest = {
        ...testData,
        id: testDocRef.id,
        uid: profile.uid,
        username: profile.username
      };
      await setDoc(testDocRef, completeTest);

      // XP level system, streaks system, metrics update
      const totalTestsInc = profile.totalTests + 1;
      const totalWordsInc = profile.totalWords + testData.wordsCount;
      const totalCharsInc = profile.totalCharacters + testData.characters;
      const totalSecsInc = profile.totalTypingSeconds + testData.time;

      const newXP = profile.xp + (testData.wpm * 3);
      const computedLvlNum = Math.floor(newXP / 1000) + 1;
      const groupIdx = Math.min(LEVEL_GROUPS.length - 1, Math.floor(computedLvlNum / 10));
      const lvlGroupName = LEVEL_GROUPS[groupIdx];

      const bestWpmCheck = Math.max(profile.bestWpm, testData.wpm);
      const runningAvgWpm = (profile.avgWpm * profile.totalTests + testData.wpm) / totalTestsInc;
      const bestAccCheck = Math.max(profile.bestAccuracy, testData.accuracy);
      const runningAvgAcc = (profile.avgAccuracy * profile.totalTests + testData.accuracy) / totalTestsInc;

      // Streaks checks
      let streakInc = profile.currentStreak;
      const lastActiveDate = new Date(profile.lastActiveAt).toDateString();
      const todayDate = new Date().toDateString();

      if (lastActiveDate !== todayDate) {
        const msDiff = new Date().getTime() - new Date(profile.lastActiveAt).getTime();
        const hourDiff = msDiff / (1000 * 3600);
        if (hourDiff <= 36) {
          streakInc += 1;
        } else {
          streakInc = 1; // broken streak
        }
      }

      const activeTitleUnlock: string[] = [...profile.unlockedTitles];
      if (bestWpmCheck >= 100 && !activeTitleUnlock.includes('Speed Demon')) {
        activeTitleUnlock.push('Speed Demon');
      }

      const updatedProfile: UserProfile = {
        ...profile,
        totalTests: totalTestsInc,
        totalWords: totalWordsInc,
        totalCharacters: totalCharsInc,
        totalTypingSeconds: totalSecsInc,
        xp: newXP,
        level: computedLvlNum,
        levelName: lvlGroupName,
        bestWpm: bestWpmCheck,
        avgWpm: runningAvgWpm,
        bestAccuracy: bestAccCheck,
        avgAccuracy: runningAvgAcc,
        currentStreak: streakInc,
        maxStreak: Math.max(profile.maxStreak, streakInc),
        lastActiveAt: new Date().toISOString(),
        unlockedTitles: activeTitleUnlock
      };

      // Review achievements unlocks
      const unlockResult = checkNewAchievementsAndBadges(updatedProfile, completeTest);
      if (unlockResult.newAchievements.length > 0 || unlockResult.newBadges.length > 0) {
        unlockResult.newAchievements.forEach((ach) => {
          updatedProfile.unlockedAchievements = [...(updatedProfile.unlockedAchievements || []), ach.id];
          // Issue dynamic in-app notification alerts
          const notif = doc(collection(db, 'notifications'));
          setDoc(notif, {
            id: notif.id,
            uid: profile.uid,
            type: 'achievement',
            title: "Trophy unlocked!",
            message: `Achievement gained: "${ach.title}" - +${ach.xpReward} XP awarded!`,
            read: false,
            createdAt: new Date().toISOString()
          });
        });

        unlockResult.newBadges.forEach((bdg) => {
          updatedProfile.unlockedBadges = [...(updatedProfile.unlockedBadges || []), bdg.id];
        });
      }

      // Write changes back to user document
      await setDoc(doc(db, 'users', profile.uid), updatedProfile);
      setProfile(updatedProfile);

    } catch (e: any) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  // MULTIPLAYER MATCH MAKING EVENTS
  const handleCreateRoom = async (type: 'public' | 'private') => {
    if (!profile) return;
    try {
      const code = Math.random().toString(36).substring(2, 7).toUpperCase();
      const roomRef = doc(db, 'rooms', code);

      const defaultProgress: PlayerProgress = {
        uid: profile.uid,
        username: profile.username,
        avatar: profile.avatar,
        country: profile.country,
        completedPercent: 0,
        currentWpm: 0,
        accuracy: 100,
        finished: false
      };

      const battleTextSample = getRandomParagraph().text;

      const newRoom: RoomBattle = {
        id: code,
        creatorId: profile.uid,
        creatorName: profile.username,
        status: 'waiting',
        type,
        textToType: battleTextSample,
        timeLimit: 120,
        createdAt: new Date().toISOString(),
        players: {
          [profile.uid]: defaultProgress
        }
      };

      await setDoc(roomRef, newRoom);
      setActiveRoom(newRoom);
    } catch (e: any) {
      alert(`Fail: ${e.message}`);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    if (!profile) return;
    const roomRef = doc(db, 'rooms', roomId);
    const snap = await getDoc(roomRef);

    if (!snap.exists()) {
      throw new Error(`Room with code "${roomId}" does not exist.`);
    }

    const roomData = snap.data() as RoomBattle;

    const defaultProgress: PlayerProgress = {
      uid: profile.uid,
      username: profile.username,
      avatar: profile.avatar,
      country: profile.country,
      completedPercent: 0,
      currentWpm: 0,
      accuracy: 100,
      finished: false
    };

    const updatedPlayers = {
      ...roomData.players,
      [profile.uid]: defaultProgress
    };

    await updateDoc(roomRef, { players: updatedPlayers });
    setActiveRoom({ ...roomData, players: updatedPlayers });
  };

  const handleLeaveRoom = async () => {
    if (!profile || !activeRoom) return;
    const roomRef = doc(db, 'rooms', activeRoom.id);
    
    const docSnap = await getDoc(roomRef);
    if (docSnap.exists()) {
      const rData = docSnap.data() as RoomBattle;
      const remPlayers = { ...rData.players };
      delete remPlayers[profile.uid];

      if (Object.keys(remPlayers).length === 0) {
        await deleteDoc(roomRef);
      } else {
        await updateDoc(roomRef, { players: remPlayers });
      }
    }
    setActiveRoom(null);
  };

  const handleStartBattle = async () => {
    if (!activeRoom) return;
    const roomRef = doc(db, 'rooms', activeRoom.id);
    await updateDoc(roomRef, { status: 'starting' });
    
    setTimeout(async () => {
      await updateDoc(roomRef, { status: 'active' });
    }, 4000);
  };

  const handleUpdateProgress = async (percent: number, currentWpm: number, accuracy: number, finished: boolean) => {
    if (!profile || !activeRoom) return;
    const roomRef = doc(db, 'rooms', activeRoom.id);

    const plProg: PlayerProgress = {
      uid: profile.uid,
      username: profile.username,
      avatar: profile.avatar,
      country: profile.country,
      completedPercent: percent,
      currentWpm,
      accuracy,
      finished,
      finishedTime: finished ? performance.now() : undefined
    };

    await updateDoc(roomRef, {
      [`players.${profile.uid}`]: plProg
    });
  };

  // FRIENDS OPERATIONS LIST
  const handleSendFriendRequest = async (targetUsername: string) => {
    if (!profile) return;
    // Query target node
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('username', '==', targetUsername.toLowerCase().trim()));
    const snap = await getDocs(q);

    if (snap.empty) {
      throw new Error(`User @${targetUsername} does not exist.`);
    }

    const tUser = snap.docs[0].data() as UserProfile;
    const rId = `${profile.uid}_${tUser.uid}`;

    await setDoc(doc(db, 'friend_requests', rId), {
      id: rId,
      senderId: profile.uid,
      senderUsername: profile.username,
      senderAvatar: profile.avatar,
      receiverId: tUser.uid,
      receiverUsername: tUser.username,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
  };

  const handleAcceptRequest = async (reqId: string) => {
    const reqRef = doc(db, 'friend_requests', reqId);
    const snap = await getDoc(reqRef);

    if (snap.exists()) {
      const data = snap.data() as FriendRequest;
      await updateDoc(reqRef, { status: 'accepted' });

      // Build real reciprocal friendship nodes
      const fDoc1 = doc(collection(db, 'friends'));
      await setDoc(fDoc1, {
        id: fDoc1.id,
        userId: data.senderId,
        friendId: data.receiverId,
        friendUsername: data.receiverUsername,
        friendCountry: 'Uzbekistan',
        createdAt: new Date().toISOString()
      });

      const fDoc2 = doc(collection(db, 'friends'));
      await setDoc(fDoc2, {
        id: fDoc2.id,
        userId: data.receiverId,
        friendId: data.senderId,
        friendUsername: data.senderUsername,
        friendCountry: 'Uzbekistan',
        createdAt: new Date().toISOString()
      });
    }
  };

  const handleRejectRequest = async (reqId: string) => {
    await updateDoc(doc(db, 'friend_requests', reqId), { status: 'rejected' });
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!profile) return;
    // Query relationships to wipe clean bilateral tracks
    const q1 = query(collection(db, 'friends'), where('userId', '==', profile.uid), where('friendId', '==', friendId));
    const snap1 = await getDocs(q1);
    snap1.forEach(async (d) => await deleteDoc(doc(db, 'friends', d.id)));

    const q2 = query(collection(db, 'friends'), where('userId', '==', friendId), where('friendId', '==', profile.uid));
    const snap2 = await getDocs(q2);
    snap2.forEach(async (d) => await deleteDoc(doc(db, 'friends', d.id)));
  };

  // PROFILE COSMETICS
  const handleEquipTitle = async (title: string) => {
    if (!profile) return;
    await updateDoc(doc(db, 'users', profile.uid), { activeTitle: title });
    setProfile({ ...profile, activeTitle: title });
  };

  const handleUpdateBanner = async (banner: string) => {
    if (!profile) return;
    await updateDoc(doc(db, 'users', profile.uid), { banner });
    setProfile({ ...profile, banner });
  };

  // ADM CONTROL BOARD TRG
  const handleToggleMaintenanceMode = async () => {
    const act = !maintenanceMode;
    await setDoc(doc(db, 'settings', 'maintenance'), { active: act });
    setMaintenanceMode(act);
  };

  const handleWarnUser = async (uid: string, reason: string) => {
    const wRef = doc(collection(db, 'warnings'));
    await setDoc(wRef, {
      id: wRef.id,
      uid,
      reason,
      issuedBy: 'Owner / Board',
      createdAt: new Date().toISOString()
    });

    await updateDoc(doc(db, 'users', uid), { status: 'warned' });
  };

  const handleBanUser = async (uid: string, reason: string, durationDays: number) => {
    const bRef = doc(collection(db, 'bans'));
    await setDoc(bRef, {
      id: bRef.id,
      uid,
      reason,
      issuedBy: 'Owner / Board',
      expiresAt: new Date(Date.now() + durationDays * 24 * 3600000).toISOString(),
      createdAt: new Date().toISOString()
    });

    await updateDoc(doc(db, 'users', uid), { status: 'banned' });
  };

  const handleUnbanUser = async (uid: string) => {
    await updateDoc(doc(db, 'users', uid), { status: 'active' });
  };

  const handleResolveReport = async (reportId: string) => {
    await deleteDoc(doc(db, 'reports', reportId));
  };

  const handleCreateTournament = async (title: string, type: 'daily' | 'weekly' | 'monthly', textToType: string) => {
    const tRef = doc(collection(db, 'tournaments'));
    await setDoc(tRef, {
      id: tRef.id,
      title,
      type,
      status: 'active',
      textToType,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 7 * 24 * 360000).toISOString(),
      leaderboard: [],
      createdAt: new Date().toISOString()
    });
  };

  // Standard Theme pairing mapper
  const currentThemePreset = THEME_PRESETS.find(t => t.id === settings.theme) || THEME_PRESETS[0];

  return (
    <div className={`${currentThemePreset.bg} ${currentThemePreset.text} min-h-screen transition-colors duration-300 font-sans p-0 m-0 relative`}>
      {/* Absolute Overlord Screen blocker matching Security Specs on banned nodes */}
      {profile && profile.status === 'banned' && (
        <div className="fixed inset-0 bg-black backdrop-blur-md z-[100] flex flex-col items-center justify-center space-y-4 p-6">
          <AlertTriangle className="w-16 h-16 text-rose-500 animate-bounce" />
          <h1 className="text-3xl font-extrabold text-white">ACCESS BLOCKED</h1>
          <p className="text-sm text-slate-400 max-w-sm text-center leading-relaxed">Your TYPEVERSE account status has been marked as banned due to macro telemetry signature triggers.</p>
          <button onClick={handleLogout} className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-6 py-2 rounded-xl transition">LOG OUT OF SYSTEM</button>
        </div>
      )}

      {/* Global Realtime System Maintenance Screen */}
      {maintenanceMode && profile?.role !== 'ROLE_OWNER' && (
        <div className="fixed inset-0 bg-slate-950/98 backdrop-blur z-[99] flex flex-col items-center justify-center space-y-3 p-6">
          <GearIcon className="w-14 h-14 text-indigo-400 animate-spin" />
          <h1 className="text-2xl font-bold text-white">Scheduled Maintenance Active</h1>
          <p className="text-sm text-slate-400 max-w-sm text-center">TYPEVERSE is currently upgrading security engines. We'll be typing shortly! Thank you for your patience.</p>
        </div>
      )}

      {/* First-login Google account selector popup overlay */}
      {showRegForm && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-45 flex items-center justify-center p-4">
          <form onSubmit={handleRegisterSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 text-left shadow-2xl">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Complete Typeverse Registration
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Choose Username</label>
              <input
                type="text"
                required
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="Unique moniker e.g., speedracer"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-xs font-mono"
              />
            </div>

            {/* Avatar Selector list */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Select Character Avatar (Optional)</label>
              <div className="grid grid-cols-4 gap-2">
                {BUILT_IN_AVATARS.map((av) => (
                  <button
                    type="button"
                    key={av}
                    onClick={() => setRegAvatar(av)}
                    className={`py-2 text-2xl rounded-xl border transition ${
                      regAvatar === av ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-800 bg-slate-950 hover:bg-slate-900'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRegAvatar('skip')}
                className={`w-full py-2 text-xs font-bold rounded-xl border ${
                  regAvatar === 'skip' ? 'border-indigo-550' : 'border-slate-800 text-slate-400'
                }`}
              >
                Use Google Profile Photo
              </button>
              <span className="text-[10px] text-slate-500 block">Adding a profile picture is optional.</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Your Country</label>
              <select
                value={regCountry}
                onChange={(e) => setRegCountry(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300"
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {regError && <div className="text-red-400 text-xs font-semibold font-mono bg-red-950/20 p-2 rounded-xl">{regError}</div>}

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              FINALIZE REGISTRATION
            </button>
          </form>
        </div>
      )}

      {/* Main Container Wrapper Layout */}
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-8 flex flex-col justify-between min-h-screen">
        {/* Navigation block */}
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-black text-white text-xl shadow shadow-indigo-600/30">
              TV
            </span>
            <div className="text-left">
              <h1 className="text-xl font-extrabold tracking-tight text-white leading-none">TYPEVERSE</h1>
              <span className="text-[10px] uppercase font-mono tracking-widest text-[#00ff41] leading-none block mt-1">Uzb Speed Arena</span>
            </div>
          </div>

          <nav id="header-nav" className="flex flex-wrap gap-1 items-center">
            {[
              { id: 'home', label: 'Home', icon: Sparkles },
              { id: 'battles', label: 'Battles', icon: Swords },
              { id: 'leaderboards', label: 'Leaderboard', icon: Trophy },
              { id: 'friends', label: 'Friends', icon: Users },
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'settings', label: 'Settings', icon: GearIcon }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`nav-tab-${tab.id}`}
                  onClick={() => {
                    setSelectedProfileUser(null);
                    setActiveTab(tab.id as any);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide transition-all ${
                    activeTab === tab.id
                      ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/15'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline-block">{tab.label}</span>
                </button>
              );
            })}

            {profile?.role === 'ROLE_OWNER' && (
              <button
                onClick={() => setActiveTab('owner')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  activeTab === 'owner'
                    ? 'bg-red-950/20 border-red-500/20 text-red-400'
                    : 'border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Shield className="w-4 h-4 text-red-500" />
                <span>Admin</span>
              </button>
            )}
          </nav>

          {/* User profile capsule info */}
          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <div className="flex items-center gap-2.5">
                <div className="text-right hidden sm:block">
                  <span className="text-xs font-bold text-slate-205 block">{profile.username}</span>
                  <span className="text-[10px] text-slate-550 block font-mono">Lvl {profile.level} • {profile.xp} XP</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-850 text-slate-400 hover:text-rose-400 transition"
                  title="Logout Session"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogin}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition shadow-lg shadow-indigo-600/20"
              >
                Google Log In
              </button>
            )}
          </div>
        </header>

        {/* Unified App notification boards system */}
        {profile && notifications.filter(n => !n.read).length > 0 && (
          <div className="space-y-2">
            {notifications.filter(n => !n.read).map((notif) => (
              <div key={notif.id} className="bg-indigo-950/20 border border-indigo-500/20 px-4 py-3 rounded-2xl flex justify-between items-center text-xs text-indigo-300 shadow text-left">
                <div>
                  <h4 className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    {notif.title}
                  </h4>
                  <p className="text-[11px] text-indigo-350">{notif.message}</p>
                </div>
                <button
                  onClick={async () => await updateDoc(doc(db, 'notifications', notif.id), { read: true })}
                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded-lg transition"
                >
                  ACKNOWLEDGE
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Global Routing screens structure view matching tabs */}
        <main className="flex-1 py-4">
          {!profile && activeTab === 'home' ? (
            <div className="py-24 text-center space-y-6 max-w-xl mx-auto rounded-3xl border border-slate-850 p-8 bg-slate-950/20 shadow">
              <div className="w-14 h-14 bg-indigo-600/10 border border-indigo-500/30 rounded-2xl flex items-center justify-center mx-auto text-3xl">
                ⌨️
              </div>
              <h2 className="text-2xl font-black text-white">Unlock the Ultimate typing platform</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Log in securely using Google to unlock active leagues, challenge peers, claim rare visual credentials, track goals, and submit verified competitive scores.
              </p>
              <button
                onClick={handleLogin}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-8 py-3 rounded-xl transition shadow shadow-indigo-500/30"
              >
                Sign In With Google
              </button>
            </div>
          ) : (
            <>
              {/* HOME SCREEN */}
              {activeTab === 'home' && profile && (
                <div id="tab-home" className="space-y-8">
                  {/* Mode picking control console */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-900/40 rounded-2xl border border-slate-805 shadow">
                    <div className="flex gap-2.5">
                      <button
                        onClick={() => { setTypingMode('time'); setTypingValue('30'); }}
                        className={`px-4.5 py-1.5 rounded-lg text-xs font-extrabold border transition ${
                          typingMode === 'time'
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ⏱️ TIME SECTIONS
                      </button>
                      <button
                        onClick={() => { setTypingMode('words'); setTypingValue('25'); }}
                        className={`px-4.5 py-1.5 rounded-lg text-xs font-extrabold border transition ${
                          typingMode === 'words'
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                            : 'bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        🔤 WORD LIMITS
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      {typingMode === 'time' ? (
                        ['15', '30', '60', '120'].map((val) => (
                          <button
                            key={val}
                            onClick={() => setTypingValue(val)}
                            className={`px-3 py-1 rounded text-xs font-mono font-bold ${
                              typingValue === val ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-350'
                            }`}
                          >
                            {val}s
                          </button>
                        ))
                      ) : (
                        ['10', '25', '50', '100'].map((val) => (
                          <button
                            key={val}
                            onClick={() => setTypingValue(val)}
                            className={`px-3 py-1 rounded text-xs font-mono font-bold ${
                              typingValue === val ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-350'
                            }`}
                          >
                            {val}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Engine box */}
                  <TypingArea
                    settings={settings}
                    activeMode={typingMode}
                    activeValue={typingValue}
                    onTestComplete={handleTestComplete}
                  />

                  {/* Goals checklist wrapper */}
                  <div className="bg-slate-900/30 border border-slate-850/80 p-5 rounded-2xl text-left space-y-4 shadow">
                    <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                      <Zap className="w-4.5 h-4.5 text-indigo-400" />
                      Active Typist Objectives
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono">
                      <div className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl space-y-2">
                        <span className="text-[10px] text-slate-550 block">SPEED OBJECTIVE</span>
                        <span className="text-sm font-bold block text-slate-300">Crack 100 WPM score</span>
                        <div className="w-full bg-slate-900 h-2 rounded p-0.5">
                          <div className="bg-emerald-500 h-1 rounded" style={{ width: `${Math.min(100, (profile.bestWpm / 100) * 100)}%` }}></div>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl space-y-2">
                        <span className="text-[10px] text-slate-550 block">MARATHON TRIAL</span>
                        <span className="text-sm font-bold block text-slate-300">Reach 50 Speed Tests ({profile.totalTests}/50)</span>
                        <div className="w-full bg-slate-900 h-2 rounded p-0.5">
                          <div className="bg-indigo-500 h-1 rounded" style={{ width: `${Math.min(100, (profile.totalTests / 50) * 100)}%` }}></div>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl space-y-2">
                        <span className="text-[10px] text-slate-550 block">PRECISION MATRIX</span>
                        <span className="text-sm font-bold block text-slate-300">Crack 99% accuracy bar</span>
                        <div className="w-full bg-slate-900 h-2 rounded p-0.5">
                          <div className="bg-cyan-500 h-1 rounded" style={{ width: `${Math.min(100, (profile.bestAccuracy / 99) * 100)}%` }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* BATTLES LOBBIES STRUCTURE */}
              {activeTab === 'battles' && profile && (
                <RoomBattleView
                  rooms={battles}
                  activeRoom={activeRoom}
                  onCreateRoom={handleCreateRoom}
                  onJoinRoom={handleJoinRoom}
                  onLeaveRoom={handleLeaveRoom}
                  onStartBattle={handleStartBattle}
                  onUpdateProgress={handleUpdateProgress}
                  onSubmitRoomInvite={async (friendId) => {
                    // Send Invitation notifications to users
                    const invitedNotif = doc(collection(db, 'notifications'));
                    await setDoc(invitedNotif, {
                      id: invitedNotif.id,
                      uid: friendId,
                      type: 'battle_invite',
                      title: "Challenger Alert!",
                      message: `@${profile.username} is inviting you to join real-time room "${activeRoom?.id}"`,
                      read: false,
                      createdAt: new Date().toISOString()
                    });
                  }}
                  currentUser={profile}
                  friendsList={friends}
                />
              )}

              {/* LEADERBOARDS REGISTRY */}
              {activeTab === 'leaderboards' && profile && (
                <LeaderboardArea
                  users={allUsers}
                  onSelectUser={(clickedProfile) => {
                    setSelectedProfileUser(clickedProfile);
                    setActiveTab('profile');
                  }}
                />
              )}

              {/* FRIENDS MANAGEMENT MODULES */}
              {activeTab === 'friends' && profile && (
                <FriendSystem
                  friends={friends}
                  pendingRequests={pendingRequests}
                  onSendRequest={handleSendFriendRequest}
                  onAcceptRequest={handleAcceptRequest}
                  onRejectRequest={handleRejectRequest}
                  onRemoveFriend={handleRemoveFriend}
                  currentUser={profile}
                />
              )}

              {/* USER PROFILE GALLERY */}
              {activeTab === 'profile' && profile && (
                <UserProfileView
                  profile={selectedProfileUser || profile}
                  tests={tests}
                  isOwnProfile={selectedProfileUser === null || selectedProfileUser.uid === profile.uid}
                  onEquipTitle={handleEquipTitle}
                  onUpdateBanner={handleUpdateBanner}
                />
              )}

              {/* SETTINGS PANEL CONFIGURATION */}
              {activeTab === 'settings' && profile && (
                <SettingsArea
                  settings={settings}
                  onUpdateSettings={(newSettings) => setSettings(newSettings)}
                />
              )}

              {/* OWNER PORTAL (VERIFIED EXCLUSIVELY FOR EMAIL OWNER MATCH) */}
              {activeTab === 'owner' && profile?.role === 'ROLE_OWNER' && (
                <OwnerPanel
                  users={allUsers}
                  reports={reports}
                  cheatLogs={cheatLogs}
                  warnings={warnings}
                  bans={bans}
                  tournaments={tournaments}
                  maintenanceMode={maintenanceMode}
                  onToggleMaintenance={handleToggleMaintenanceMode}
                  onWarnUser={handleWarnUser}
                  onBanUser={handleBanUser}
                  onUnbanUser={handleUnbanUser}
                  onResolveReport={handleResolveReport}
                  onCreateTournament={handleCreateTournament}
                  onSendAnnouncement={async (msg) => {
                    // Broadcast notification across all platform users
                    for (const u of allUsers) {
                      const broadcastNode = doc(collection(db, 'notifications'));
                      await setDoc(broadcastNode, {
                        id: broadcastNode.id,
                        uid: u.uid,
                        type: 'tournament',
                        title: "System Broadcast Alert",
                        message: msg,
                        read: false,
                        createdAt: new Date().toISOString()
                      });
                    }
                  }}
                />
              )}
            </>
          )}
        </main>

        {/* Global Footer credits matching Humility guidelines */}
        <footer className="pt-8 border-t border-slate-900 text-center space-y-1.5 text-xs text-slate-550 block font-mono clear-both">
          <p>© {new Date().getFullYear()} TYPEVERSE Systems • Created in Uzbekistan with professional standard designs.</p>
          <span className="text-[10px] text-indigo-400 block tracking-wide">Enterprise Relational DB Sync Active</span>
        </footer>
      </div>
    </div>
  );
}
