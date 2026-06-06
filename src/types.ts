/**
 * SPDX-License-Identifier: Apache-2.0
 */

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
  };
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatar: string;
  banner: string;
  country: string;
  joinedAt: string; // ISO date-time
  xp: number;
  level: number;
  levelName: string;
  role: 'ROLE_USER' | 'ROLE_OWNER';
  status: 'active' | 'warned' | 'banned';
  activeTitle: string;
  unlockedTitles: string[];
  unlockedBadges: string[];
  unlockedAchievements: string[];
  currentStreak: number;
  maxStreak: number;
  lastActiveAt: string;
  bestWpm: number;
  avgWpm: number;
  bestAccuracy: number;
  avgAccuracy: number;
  totalTests: number;
  totalWords: number;
  totalCharacters: number;
  totalTypingSeconds: number;
}

export interface TypingTest {
  id: string;
  uid: string;
  username: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  mistakes: number;
  characters: number;
  wordsCount: number;
  time: number; // in seconds
  mode: 'time' | 'words';
  modeValue: string; // "15", "30", "10", "50", etc.
  createdAt: string;
  replay: ReplayEvent[];
  isGhost?: boolean;
}

export interface ReplayEvent {
  timeOffset: number; // ms since start
  charIndex: number;
  key: string;
  isCorrect: boolean;
}

export interface Friend {
  id: string; // senderId_receiverId
  userId: string;
  friendId: string;
  friendUsername: string;
  friendAvatar: string;
  friendCountry: string;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  receiverId: string;
  receiverUsername: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface PlayerProgress {
  uid: string;
  username: string;
  avatar: string;
  country: string;
  completedPercent: number;
  currentWpm: number;
  accuracy: number;
  finished: boolean;
  finishedTime?: number;
}

export interface RoomBattle {
  id: string;
  creatorId: string;
  creatorName: string;
  status: 'waiting' | 'starting' | 'active' | 'finished';
  type: 'public' | 'private';
  textToType: string;
  timeLimit: number;
  createdAt: string;
  players: Record<string, PlayerProgress>;
}

export interface AppNotification {
  id: string;
  uid: string;
  type: 'friend_request' | 'battle_invite' | 'achievement' | 'warning' | 'tournament';
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface UserReport {
  id: string;
  reporterId: string;
  reporterUsername: string;
  reportedId: string;
  reportedUsername: string;
  reason: 'cheating' | 'offensive_username' | 'spam';
  details: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface AntiCheatLog {
  id: string;
  uid: string;
  username: string;
  metric: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  actionTaken: 'warn' | 'ban' | 'block';
  logs: string;
  createdAt: string;
}

export interface ModeratorWarning {
  id: string;
  uid: string;
  reason: string;
  issuedBy: string;
  createdAt: string;
}

export interface ModeratorBan {
  id: string;
  uid: string;
  reason: string;
  issuedBy: string;
  expiresAt: string;
  createdAt: string;
}

export interface PlatformSettings {
  theme: string;
  fontFamily: string;
  fontSize: string;
  soundEffects: boolean;
  caretStyle: string;
  language: string;
}

export interface Tournament {
  id: string;
  title: string;
  type: 'daily' | 'weekly' | 'monthly';
  status: 'active' | 'finished';
  textToType: string;
  startTime: string;
  endTime: string;
  leaderboard: {
    uid: string;
    username: string;
    wpm: number;
    accuracy: number;
    timeTaken: number;
  }[];
  createdAt: string;
}

export interface PersonalGoal {
  id: string;
  title: string;
  targetMetric: 'wpm' | 'tests' | 'accuracy' | 'streak';
  targetValue: number;
  currentValue: number;
  completed: boolean;
  createdAt: string;
}
