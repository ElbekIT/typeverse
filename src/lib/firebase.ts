/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit, 
  Timestamp,
  addDoc
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';
import { UserProfile, SystemNotification, BattleRoom } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

// Check if we are running in full Firebase Mode
const isMockConfig = !firebaseConfig.apiKey || firebaseConfig.apiKey.includes('mock_');

let app;
let dbInstance: any;
let authInstance: any;

try {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
  authInstance = getAuth(app);
} catch (error) {
  console.warn("Firebase initialization failed. Running in standalone local mode.", error);
  dbInstance = null;
  authInstance = null;
}

export const db = dbInstance;
export const auth = authInstance;

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Emulation state for Local Offline Session Mode
class LocalStoreEmulation {
  private users: Record<string, UserProfile> = {};
  private results: any[] = [];
  private rooms: Record<string, BattleRoom> = {};
  private notifications: SystemNotification[] = [];
  private cheatLogs: any[] = [];
  private activeRoomId: string | null = null;
  private currentSessionUser: UserProfile | null = null;

  constructor() {
    this.loadFromStorage();
    this.initFirestoreSync_();
  }

  private initFirestoreSync_() {
    if (isMockConfig || !db) return;
    try {
      // Listen to users collection
      onSnapshot(collection(db, 'users'), (snapshot) => {
        snapshot.forEach((docSnapshot) => {
          this.users[docSnapshot.id] = docSnapshot.data() as UserProfile;
        });
        if (this.currentSessionUser && this.users[this.currentSessionUser.uid]) {
          this.currentSessionUser = this.users[this.currentSessionUser.uid];
        }
        this.save();
      });

      // Listen to rooms collection
      onSnapshot(collection(db, 'rooms'), (snapshot) => {
        snapshot.forEach((docSnapshot) => {
          this.rooms[docSnapshot.id] = docSnapshot.data() as BattleRoom;
        });
        this.save();
      });

      // Listen to notifications collection
      onSnapshot(collection(db, 'notifications'), (snapshot) => {
        const list: SystemNotification[] = [];
        snapshot.forEach((docSnapshot) => {
          list.push(docSnapshot.data() as SystemNotification);
        });
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        this.notifications = list;
        this.save();
      });
    } catch (e) {
      console.warn("Firestore listeners initialization failed", e);
    }
  }

  private loadFromStorage() {
    try {
      const u = localStorage.getItem('tv_users');
      const r = localStorage.getItem('tv_results');
      const rm = localStorage.getItem('tv_rooms');
      const n = localStorage.getItem('tv_notifications');
      const c = localStorage.getItem('tv_cheat');
      const s = localStorage.getItem('tv_session_user');

      if (u) this.users = JSON.parse(u);
      if (r) this.results = JSON.parse(r);
      if (rm) this.rooms = JSON.parse(rm);
      if (n) this.notifications = JSON.parse(n);
      if (c) this.cheatLogs = JSON.parse(c);
      if (s) this.currentSessionUser = JSON.parse(s);

      // Seed initial items if completely empty
      if (Object.keys(this.users).length === 0) {
        this.users['yuldashivagavharoy_uid'] = {
          uid: 'yuldashivagavharoy_uid',
          username: 'gavharoy',
          email: 'yuldashivagavharoy@gmail.com',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
          avatarType: 'built_in',
          country: 'Uzbekistan',
          role: 'ROLE_OWNER',
          createdAt: new Date().toISOString(),
          isBanned: false,
          warningCount: 0,
          warnings: [],
          xp: 15400,
          level: 32,
          title: 'Keyboard Master',
          bestWpm: 142,
          avgWpm: 121,
          bestAccuracy: 99.8,
          avgAccuracy: 98.2,
          totalTests: 184,
          totalWords: 9200,
          totalCharacters: 46000,
          totalTypingHours: 25.4,
          currentStreak: 12,
          maxStreak: 30,
        };
        this.users['bot_uzbekistan_speed'] = {
          uid: 'bot_uzbekistan_speed',
          username: 'uz_speedster',
          email: 'speed@uz.domain',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200',
          avatarType: 'built_in',
          country: 'Uzbekistan',
          role: 'ROLE_USER',
          createdAt: new Date().toISOString(),
          isBanned: false,
          warningCount: 0,
          warnings: [],
          xp: 8900,
          level: 18,
          title: 'Speed Demon',
          bestWpm: 122,
          avgWpm: 104,
          bestAccuracy: 98.5,
          avgAccuracy: 96.9,
          totalTests: 95,
          totalWords: 4750,
          totalCharacters: 23750,
          totalTypingHours: 12.1,
          currentStreak: 4,
          maxStreak: 14,
        };
        this.save();
      }
    } catch (e) {
      console.error("Local load failed", e);
    }
  }

  private save() {
    try {
      localStorage.setItem('tv_users', JSON.stringify(this.users));
      localStorage.setItem('tv_results', JSON.stringify(this.results));
      localStorage.setItem('tv_rooms', JSON.stringify(this.rooms));
      localStorage.setItem('tv_notifications', JSON.stringify(this.notifications));
      localStorage.setItem('tv_cheat', JSON.stringify(this.cheatLogs));
      if (this.currentSessionUser) {
        localStorage.setItem('tv_session_user', JSON.stringify(this.currentSessionUser));
      } else {
        localStorage.removeItem('tv_session_user');
      }
    } catch (e) {
      console.error("Local save failed", e);
    }
  }

  getUser(uid: string): UserProfile | null {
    return this.users[uid] || null;
  }

  getUserByUsername(username: string): UserProfile | null {
    return Object.values(this.users).find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
  }

  saveUser(user: UserProfile) {
    this.users[user.uid] = user;
    if (this.currentSessionUser && this.currentSessionUser.uid === user.uid) {
      this.currentSessionUser = user;
    }
    this.save();

    // Sync writes to Firestore
    if (!isMockConfig && db) {
      setDoc(doc(db, 'users', user.uid), user).catch((e) => {
        console.error("Firestore saveUser failed", e);
      });
    }
  }

  getAllUsers(): UserProfile[] {
    return Object.values(this.users);
  }

  getCurrentSessionUser() {
    return this.currentSessionUser;
  }

  setCurrentSessionUser(user: UserProfile | null) {
    this.currentSessionUser = user;
    this.save();
  }

  addResult(result: any) {
    this.results.push(result);
    this.save();

    // Sync test to Firestore
    if (!isMockConfig && db) {
      setDoc(doc(db, 'tests', result.id), result).catch((e) => {
        console.error("Firestore addResult failed", e);
      });
    }

    // update user stats
    const user = this.users[result.uid];
    if (user) {
      const userResults = this.results.filter(r => r.uid === result.uid);
      const totalTests = userResults.length;
      const totalWords = userResults.reduce((acc, r) => acc + r.stats.correctChars / 5, 0); // approx
      const totalCharacters = userResults.reduce((acc, r) => acc + r.stats.totalKeypresses, 0);
      const totalTypingHours = parseFloat((totalCharacters / 12000).toFixed(1));

      const avgWpm = Math.round(userResults.reduce((acc, r) => acc + r.stats.wpm, 0) / totalTests);
      const avgAccuracy = parseFloat((userResults.reduce((acc, r) => acc + r.stats.accuracy, 0) / totalTests).toFixed(1));
      const bestWpm = Math.max(...userResults.map(r => r.stats.wpm));
      const bestAccuracy = parseFloat(Math.max(...userResults.map(r => r.stats.accuracy)).toFixed(1));

      // Streak update
      const lastActive = user.lastActiveDate;
      const todayString = new Date().toDateString();
      let currentStreak = user.currentStreak || 0;
      if (!lastActive) {
        currentStreak = 1;
      } else if (lastActive !== todayString) {
        const diff = Date.now() - new Date(lastActive).getTime();
        const diffDays = diff / (1000 * 60 * 60 * 24);
        if (diffDays <= 1.5) {
          currentStreak += 1;
        } else {
          currentStreak = 1;
        }
      }
      const maxStreak = Math.max(user.maxStreak || 0, currentStreak);

      // XP & levels
      const earnedXp = Math.round(result.stats.wpm * (result.stats.accuracy / 100) * 1.5);
      const newXp = (user.xp || 0) + earnedXp;
      const level = Math.floor(Math.sqrt(newXp / 100)) + 1;

      const updatedUser = {
        ...user,
        totalTests,
        bestWpm,
        avgWpm,
        bestAccuracy,
        avgAccuracy,
        totalWords: Math.round(totalWords),
        totalCharacters,
        totalTypingHours,
        xp: newXp,
        level,
        currentStreak,
        maxStreak,
        lastActiveDate: todayString,
      };

      this.saveUser(updatedUser);
    }
  }

  getResults(uid?: string) {
    if (uid) {
      return this.results.filter(r => r.uid === uid).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
    return this.results;
  }

  addCheatLog(log: any) {
    this.cheatLogs.push(log);
    this.save();

    if (!isMockConfig && db) {
      setDoc(doc(db, 'anti_cheat_logs', log.id), log).catch((e) => {
        console.error("Firestore addCheatLog failed", e);
      });
    }
  }

  getCheatLogs() {
    return this.cheatLogs;
  }

  createRoom(host: UserProfile, isPrivate: boolean, text: string): BattleRoom {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const roomId = 'room_' + code;
    const room: BattleRoom = {
      id: roomId,
      code,
      hostUid: host.uid,
      hostUsername: host.username,
      status: 'lobby',
      isPrivate,
      createdAt: new Date().toISOString(),
      textToType: text,
      players: {
        [host.uid]: {
          uid: host.uid,
          username: host.username,
          avatarUrl: host.avatarUrl,
          country: host.country,
          progress: 0,
          wpm: 0,
          accuracy: 100,
          isFinished: false
        }
      },
      duration: 60
    };
    this.rooms[roomId] = room;
    this.activeRoomId = roomId;
    this.save();

    if (!isMockConfig && db) {
      setDoc(doc(db, 'rooms', roomId), room).catch((e) => {
        console.error("Firestore createRoom failed", e);
      });
    }
    return room;
  }

  getRoom(codeOrId: string): BattleRoom | null {
    const room = this.rooms[codeOrId] || Object.values(this.rooms).find(r => r.code === codeOrId.toUpperCase());
    return room || null;
  }

  updateRoomPlayer(roomId: string, uid: string, stats: { progress: number, wpm: number, accuracy: number, isFinished: boolean, finishedAt?: string }) {
    const room = this.rooms[roomId];
    if (room && room.players[uid]) {
      room.players[uid] = {
        ...room.players[uid],
        ...stats
      };
      this.rooms[roomId] = { ...room };
      this.save();

      if (!isMockConfig && db) {
        setDoc(doc(db, 'rooms', roomId), room).catch((e) => {
          console.error("Firestore updateRoomPlayer failed", e);
        });
      }
    }
  }

  joinRoom(roomId: string, user: UserProfile) {
    const room = this.rooms[roomId];
    if (room && !room.players[user.uid]) {
      room.players[user.uid] = {
        uid: user.uid,
        username: user.username,
        avatarUrl: user.avatarUrl,
        country: user.country,
        progress: 0,
        wpm: 0,
        accuracy: 100,
        isFinished: false
      };
      this.rooms[roomId] = { ...room };
      this.save();

      if (!isMockConfig && db) {
        setDoc(doc(db, 'rooms', roomId), room).catch((e) => {
          console.error("Firestore joinRoom failed", e);
        });
      }
    }
  }

  startRoomRace(roomId: string) {
    const room = this.rooms[roomId];
    if (room) {
      room.status = 'racing';
      room.startTime = new Date().toISOString();
      this.rooms[roomId] = { ...room };
      this.save();

      if (!isMockConfig && db) {
        setDoc(doc(db, 'rooms', roomId), room).catch((e) => {
          console.error("Firestore startRoomRace failed", e);
        });
      }
    }
  }

  getOpenRooms(): BattleRoom[] {
    return Object.values(this.rooms).filter(r => r.status === 'lobby' && !r.isPrivate);
  }

  addNotification(notif: SystemNotification) {
    this.notifications.unshift(notif);
    this.save();

    if (!isMockConfig && db) {
      setDoc(doc(db, 'notifications', notif.id), notif).catch((e) => {
        console.error("Firestore addNotification failed", e);
      });
    }
  }

  getNotifications(uid: string) {
    return this.notifications.filter(n => n.recipientUid === uid);
  }

  markNotificationsRead(uid: string) {
    this.notifications.forEach(n => {
      if (n.recipientUid === uid) {
        n.read = true;
        if (!isMockConfig && db) {
          updateDoc(doc(db, 'notifications', n.id), { read: true }).catch((e) => {
            console.error("Firestore markNotificationsRead failed", e);
          });
        }
      }
    });
    this.save();
  }

  onRoomChange(roomId: string, callback: (room: BattleRoom) => void): () => void {
    if (isMockConfig || !db) {
      const interval = setInterval(() => {
        const r = this.getRoom(roomId);
        if (r) callback(r);
      }, 1000);
      return () => clearInterval(interval);
    }
    return onSnapshot(doc(db, 'rooms', roomId), (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as BattleRoom);
      }
    });
  }
}

export async function signInWithGoogle() {
  if (isMockConfig || !auth) {
    const email = "yuldashivagavharoy@gmail.com";
    return {
      uid: 'yuldashivagavharoy_uid_simulated',
      email,
      displayName: 'Gavharoy',
      photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
    };
  }
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export const localStore = new LocalStoreEmulation();

// Helper definitions matching the Firebase requirement
export async function testFirestoreConnection(): Promise<boolean> {
  if (isMockConfig || !db) {
    console.log("Mock environment active or Firebase disabled. Running Local Engine successfully.");
    return true;
  }
  try {
    const testDoc = await getDoc(doc(db, 'system_configs', 'connection_probe'));
    return true;
  } catch (error) {
    console.debug("Firebase client is offline or loading. Transparently operating via Local SLA Client.");
    return false;
  }
}

// Initial connection validation as requested by the Firebase integration skill instructions.
testFirestoreConnection();
