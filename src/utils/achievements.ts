/**
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserProfile, TypingTest } from '../types';

export interface PlatformReward {
  id: string;
  title: string;
  description: string;
  category: 'wpm' | 'accuracy' | 'tests' | 'words' | 'streak' | 'battles' | 'special';
  type: 'achievement' | 'badge';
  reqMetric: 'wpm' | 'accuracy' | 'tests' | 'words' | 'streak' | 'battles' | 'level';
  reqValue: number;
  xpReward: number;
  iconBg: string; // Tailwind color classes
}

// Generates 510 achievements dynamically
export function getAchievements(): PlatformReward[] {
  const list: PlatformReward[] = [];

  // 1. WPM achievements (100 achievements: 10 WPM to 200 WPM, in increments of 2 WPM)
  // IDs: ach_wpm_10, ach_wpm_12, ..., ach_wpm_200
  for (let w = 10; w <= 200; w += 2) {
    let tier = "Novice";
    let bg = "bg-slate-800 text-slate-300";
    if (w >= 50) { tier = "Skilled"; bg = "bg-green-950 text-green-300 border border-green-800/50"; }
    if (w >= 90) { tier = "Expert"; bg = "bg-blue-950 text-blue-300 border border-blue-800/50"; }
    if (w >= 130) { tier = "Master"; bg = "bg-purple-950 text-purple-300 border border-purple-800/50"; }
    if (w >= 170) { tier = "Cosmic Legend"; bg = "bg-amber-950 text-amber-300 border border-amber-800/50 animate-pulse"; }

    list.push({
      id: `ach_wpm_${w}`,
      title: `${tier} Typist (${w} WPM)`,
      description: `Complete any typing session with a speed of ${w} WPM or higher`,
      category: 'wpm',
      type: 'achievement',
      reqMetric: 'wpm',
      reqValue: w,
      xpReward: w * 5,
      iconBg: bg,
    });
  }

  // 2. Accuracy achievements (100 achievements: 50% to 100%, in increments of 0.5%)
  // IDs: ach_acc_50, ach_acc_50_5, ..., ach_acc_100
  for (let a = 500; a <= 1000; a += 5) {
    const accuracyValue = a / 10;
    let rank = "Steady";
    let bg = "bg-slate-900 text-slate-400";
    if (accuracyValue >= 80) { rank = "Marksman"; bg = "bg-teal-950 text-teal-300 border border-teal-800/50"; }
    if (accuracyValue >= 95) { rank = "Sniper"; bg = "bg-indigo-950 text-indigo-300 border border-indigo-800/50"; }
    if (accuracyValue >= 99) { rank = "Surgeon"; bg = "bg-emerald-950 text-emerald-300 border border-emerald-800/50"; }
    if (accuracyValue === 100) { rank = "God of Precision"; bg = "bg-yellow-950 text-yellow-300 border border-yellow-500/50 shadow-lg shadow-yellow-500/10"; }

    list.push({
      id: `ach_acc_${a}`,
      title: `${rank} Accuracy (${accuracyValue}%)`,
      description: `Complete any typing session with ${accuracyValue}% accuracy or higher`,
      category: 'accuracy',
      type: 'achievement',
      reqMetric: 'accuracy',
      reqValue: accuracyValue,
      xpReward: Math.floor(accuracyValue * 8),
      iconBg: bg,
    });
  }

  // 3. Completed Tests Achievements (100 achievements: 1 to 100 tests consecutively)
  // IDs: ach_tests_1, ach_tests_2, ..., ach_tests_100
  for (let t = 1; t <= 100; t++) {
    list.push({
      id: `ach_tests_${t}`,
      title: `Typing Marathoner Tier ${t}`,
      description: `Complete ${t} keyboard tests on Typeverse`,
      category: 'tests',
      type: 'achievement',
      reqMetric: 'tests',
      reqValue: t,
      xpReward: t * 10,
      iconBg: "bg-indigo-950/80 text-indigo-200 border border-indigo-700/40",
    });
  }

  // 4. Completed Words Achievements (100 achievements: 50 to 5000 words in steps of 50)
  // IDs: ach_words_50, ach_words_100, ..., ach_words_5000
  for (let w = 50; w <= 5000; w += 50) {
    list.push({
      id: `ach_words_${w}`,
      title: `Lexicon Scholar ${w}`,
      description: `Reach a total of ${w} completed words across all tests`,
      category: 'words',
      type: 'achievement',
      reqMetric: 'words',
      reqValue: w,
      xpReward: Math.floor(w * 0.5),
      iconBg: "bg-cyan-950/80 text-cyan-200 border border-cyan-800/40",
    });
  }

  // 5. Streaks Achievements (100 achievements: 1 day to 100 days)
  // IDs: ach_streak_1, ach_streak_2, ..., ach_streak_100
  for (let s = 1; s <= 100; s++) {
    let tier = "Daily";
    let bg = "bg-rose-950/80 text-rose-200 border border-rose-800/40";
    if (s >= 30) { tier = "Undisputed Streak Champion"; bg = "bg-red-950 text-red-300 border border-red-500/50"; }
    list.push({
      id: `ach_streak_${s}`,
      title: `${tier} - ${s} Days`,
      description: `Maintain a typing streak of ${s} consecutive days`,
      category: 'streak',
      type: 'achievement',
      reqMetric: 'streak',
      reqValue: s,
      xpReward: s * 25,
      iconBg: bg,
    });
  }

  // 6. Realtime Battles Achievements (10 extra standalone achievements)
  for (let b = 1; b <= 10; b++) {
    list.push({
      id: `ach_battle_${b * 5}`,
      title: `Arena Gladiator level ${b}`,
      description: `Win ${b * 5} multiplayer battles`,
      category: 'battles',
      type: 'achievement',
      reqMetric: 'battles',
      reqValue: b * 5,
      xpReward: b * 100,
      iconBg: "bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-800",
    });
  }

  return list;
}

// Generates 510 unique, corresponding badges dynamically
export function getBadges(): PlatformReward[] {
  const list: PlatformReward[] = [];

  // WPM Badge Levels (100 items: bg colors matching prestige)
  for (let w = 10; w <= 200; w += 2) {
    let color = "from-neutral-500 to-neutral-700";
    if (w >= 70) color = "from-green-500 to-teal-700";
    if (w >= 110) color = "from-sky-500 to-blue-700";
    if (w >= 150) color = "from-fuchsia-500 to-indigo-700";
    if (w >= 180) color = "from-amber-400 to-red-600 animate-pulse";

    list.push({
      id: `badge_wpm_${w}`,
      title: `${w} WPM Emblem`,
      description: `Honoring typists who reached ${w} Words per Minute`,
      category: 'wpm',
      type: 'badge',
      reqMetric: 'wpm',
      reqValue: w,
      xpReward: 0,
      iconBg: `bg-gradient-to-br ${color} text-white shadow-md`,
    });
  }

  // Accuracy badge structures (100 items: 50% to 100%)
  for (let a = 500; a <= 1000; a += 5) {
    const val = a / 10;
    list.push({
      id: `badge_acc_${a}`,
      title: `${val}% Accuracy Crest`,
      description: `Acquired for registering a test of of ${val}% correctness`,
      category: 'accuracy',
      type: 'badge',
      reqMetric: 'accuracy',
      reqValue: val,
      xpReward: 0,
      iconBg: "bg-gradient-to-tr from-emerald-600 to-teal-800 text-teal-100 shadow",
    });
  }

  // Completed Tests Badges (100 items)
  for (let t = 1; t <= 100; t++) {
    list.push({
      id: `badge_tests_${t}`,
      title: `Century Member Medal ${t}`,
      description: `Successfully cataloged ${t} tests on TYPEVERSE`,
      category: 'tests',
      type: 'badge',
      reqMetric: 'tests',
      reqValue: t,
      xpReward: 0,
      iconBg: "bg-gradient-to-br from-indigo-500 to-blue-800 text-blue-100 shadow-sm",
    });
  }

  // Completed Words Badges (100 items)
  for (let w = 50; w <= 5000; w += 50) {
    list.push({
      id: `badge_words_${w}`,
      title: `Lexicon Badge ${w}`,
      description: `Wrote a running total of ${w} words`,
      category: 'words',
      type: 'badge',
      reqMetric: 'words',
      reqValue: w,
      xpReward: 0,
      iconBg: "bg-gradient-to-tr from-violet-600 to-pink-800 text-pink-100",
    });
  }

  // Streaks Badges (100 items)
  for (let s = 1; s <= 100; s++) {
    list.push({
      id: `badge_streak_${s}`,
      title: `Fire Ribbon (${s}d)`,
      description: `Granted for preserving typing rhythm for ${s} days`,
      category: 'streak',
      type: 'badge',
      reqMetric: 'streak',
      reqValue: s,
      xpReward: 0,
      iconBg: "bg-gradient-to-br from-orange-400 to-red-600 text-orange-950 shadow shadow-orange-500/20 font-bold",
    });
  }

  // Battles Completed Badges (10 items)
  for (let b = 1; b <= 10; b++) {
    list.push({
      id: `badge_battle_${b * 5}`,
      title: `Vanquisher's Emblem Level ${b}`,
      description: `Logged a victorious tally of ${b * 5} battlefield matches`,
      category: 'battles',
      type: 'badge',
      reqMetric: 'battles',
      reqValue: b * 5,
      xpReward: b * 50,
      iconBg: "bg-gradient-to-br from-purple-600 to-fuchsia-800 text-purple-100 border border-purple-500/30 shadow-md",
    });
  }

  return list;
}

// Calculates newly unlocked achievements and badges
export function checkNewAchievementsAndBadges(
  profile: UserProfile,
  completedTest: TypingTest
): {
  newAchievements: PlatformReward[];
  newBadges: PlatformReward[];
} {
  const currentAchievementsList = getAchievements();
  const currentBadgesList = getBadges();

  const currentUnlockedA = new Set(profile.unlockedAchievements || []);
  const currentUnlockedB = new Set(profile.unlockedBadges || []);

  const newlyUnlockedA: PlatformReward[] = [];
  const newlyUnlockedB: PlatformReward[] = [];

  // Metrics evaluator helper
  const getMetricValue = (metric: string): number => {
    switch (metric) {
      case 'wpm':
        return completedTest.wpm;
      case 'accuracy':
        return completedTest.accuracy;
      case 'tests':
        return profile.totalTests + 1; // including the current one
      case 'words':
        return profile.totalWords + completedTest.wordsCount;
      case 'streak':
        return profile.currentStreak;
      case 'level':
        return profile.level;
      default:
        return 0;
    }
  };

  // Evaluate achievements
  for (const ach of currentAchievementsList) {
    if (!currentUnlockedA.has(ach.id)) {
      const liveVal = getMetricValue(ach.reqMetric);
      if (liveVal >= ach.reqValue) {
        newlyUnlockedA.push(ach);
      }
    }
  }

  // Evaluate badges
  for (const b of currentBadgesList) {
    if (!currentUnlockedB.has(b.id)) {
      const liveVal = getMetricValue(b.reqMetric);
      if (liveVal >= b.reqValue) {
        newlyUnlockedB.push(b);
      }
    }
  }

  return {
    newAchievements: newlyUnlockedA,
    newBadges: newlyUnlockedB,
  };
}
