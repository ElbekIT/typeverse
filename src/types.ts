export enum Language {
  ENGLISH = 'en',
  UZBEK = 'uz',
  TURKISH = 'tr',
  RUSSIAN = 'ru'
}

export enum Theme {
  CARBON = 'carbon',
  CYBERPUNK = 'cyberpunk',
  NORD = 'nord',
  SERIKA_DARK = 'serika_dark',
  MOUSTACHE = 'moustache'
}

export enum CaretStyle {
  LINE = 'line',
  BLOCK = 'block',
  UNDERLINE = 'underline',
  HIDDEN = 'hidden'
}

export interface KeyboardHeatmap {
  mostUsedKeys: Record<string, number>;
  mostMistypedKeys: Record<string, number>;
}

export interface ActivityLog {
  [date: string]: number; // e.g. "2026-06-06": 12 (number of sessions completed)
}

export interface UserStats {
  uid: string;
  username: string;
  email: string;
  country: 'Uzbekistan' | 'Kazakhstan' | 'Turkey' | 'Russia' | 'Global';
  level: number;
  xp: number;
  streak: number;
  lastActive: string;
  gamesPlayed: number;
  avgWpm: number;
  bestWpm: number;
  keyboardHeatmap?: KeyboardHeatmap;
  activityLog?: ActivityLog;
  isBanned?: boolean;
  warnings?: string[];
  createdAt: string;
  // Custom customizer configurations
  theme?: Theme;
  font?: string;
  fontSize?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  soundEnabled?: boolean;
  caretStyle?: CaretStyle;
  language?: Language;
}

export interface FriendRelation {
  friendId: string;
  friendUsername: string;
  friendCountry: string;
  status: 'pending_sent' | 'pending_received' | 'friends' | 'following';
  updatedAt: string;
}

export interface ReplayAction {
  char: string;
  time: number; // millisecond timestamp relative to start
  type: 'input' | 'delete' | 'correct' | 'error';
  index: number;
}

export interface TypingRecord {
  recordId: string;
  userId: string;
  username: string;
  wpm: number;
  accuracy: number;
  duration: 15 | 30 | 60 | 120;
  country: string;
  createdAt: string;
  replayData?: ReplayAction[];
}

export interface BattleInvite {
  battleId: string;
  hostId: string;
  hostUsername: string;
  opponentId: string;
  opponentUsername: string;
  status: 'waiting' | 'active' | 'completed';
  textToType: string;
  hostWpm: number;
  hostProgress: number;
  opponentWpm: number;
  opponentProgress: number;
  winnerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserNotification {
  notificationId: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  type: 'friend_request' | 'friend_accept' | 'battle_invite' | 'battle_started' | 'achievement' | 'warning' | 'report_action';
  relatedId?: string;
  status: 'unread' | 'read';
  createdAt: string;
}

export interface ReportItem {
  reportId: string;
  reporterId: string;
  reporterUsername: string;
  reportedId: string;
  reportedUsername: string;
  type: 'cheating' | 'offensive_username' | 'spam';
  reason: string;
  analysis?: {
    wpm: number;
    consistencyScore: number;
    isFlaggedByAntiCheat: boolean;
    flagReason?: string;
  };
  status: 'pending' | 'resolved';
  createdAt: string;
}

export interface AntiCheatMetrics {
  typingRhythmConsistency: number; // consistency coefficient
  minKeyDelay: number; // in ms
  maxWpm: number;
  reactionTime: number; // ms to start typing second word
  impossibleWpmFlag: boolean;
  botPatternDetected: boolean;
}
