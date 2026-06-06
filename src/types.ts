/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatarUrl: string;
  avatarType: 'google' | 'built_in' | 'none';
  country: 'Uzbekistan' | 'Kazakhstan' | 'Turkey' | 'Russia' | 'Other';
  role: 'ROLE_USER' | 'ROLE_OWNER';
  createdAt: string;
  isBanned: boolean;
  banReason?: string;
  warningCount: number;
  warnings: Array<{
    id: string;
    reason: string;
    timestamp: string;
  }>;
  xp: number;
  level: number;
  title: string;
  bestWpm: number;
  avgWpm: number;
  bestAccuracy: number;
  avgAccuracy: number;
  totalTests: number;
  totalWords: number;
  totalCharacters: number;
  totalTypingHours: number;
  currentStreak: number;
  maxStreak: number;
  lastActiveDate?: string;
  bannedAt?: string;
}

export type TypingMode = 'time' | 'words';

export interface TypingStats {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  totalKeypresses: number;
  timeTaken: number;
  mode: TypingMode;
  modeValue: number;
  wpmHistory: number[];
  accuracyHistory: number[];
  errorsByChar: Record<string, number>;
  heatmap: Record<string, number>;
}

export interface Achievement {
  id: string;
  category: 'wpm' | 'tests' | 'accuracy' | 'streak' | 'interactive' | 'special';
  title: string;
  description: string;
  requirement: number;
  unlockedAt?: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  icon: string;
  color: string;
  unlockedAt?: string;
}

export interface BattleRoom {
  id: string;
  code: string;
  hostUid: string;
  hostUsername: string;
  status: 'lobby' | 'countdown' | 'racing' | 'completed';
  isPrivate: boolean;
  createdAt: string;
  textToType: string;
  players: Record<string, {
    uid: string;
    username: string;
    avatarUrl: string;
    country: string;
    progress: number; // 0 to 1
    wpm: number;
    accuracy: number;
    isFinished: boolean;
    finishedAt?: string;
  }>;
  startTime?: string;
  duration: number; // in seconds, default 60
}

export interface SystemNotification {
  id: string;
  recipientUid: string;
  type: 'friend_request' | 'battle_invite' | 'achievement_unlocked' | 'tournament_event' | 'warning';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  metadata?: Record<string, any>;
}

export interface FollowerRecord {
  uid: string;
  followedUid: string;
  createdAt: string;
}

export interface FriendRecord {
  id: string;
  userA: string;
  userB: string;
  status: 'pending' | 'accepted';
  senderUid: string;
  createdAt: string;
}

export interface AntiCheatLog {
  id: string;
  uid: string;
  username: string;
  testWpm: number;
  testAccuracy: number;
  reason: string;
  rhythmVariance: number;
  impossibleWpm: boolean;
  correctionsCount: number;
  timestamp: string;
  keyDelaysStdDev: number;
  userAgent: string;
}

export interface GlobalAnnouncement {
  id: string;
  authorEmail: string;
  message: string;
  createdAt: string;
  active: boolean;
}
