import React, { useState, useEffect } from 'react';
import { User, Flag, MessageSquare, AlertTriangle, ShieldCheck, HeartPulse, UserPlus, UserMinus, Plus } from 'lucide-react';
import { db, collection, getDocs, setDoc, query, where, doc, getDoc, updateDoc, deleteDoc, handleFirestoreError, OperationType, addDoc } from '../firebase';
import { UserStats, FriendRelation, TypingRecord, ReportItem, UserNotification } from '../types';
import Heatmaps from './Heatmaps';

interface ProfileProps {
  currentUser: UserStats;
  targetUsername?: string;
  onNavigateHome?: () => void;
  onSendNotification?: (notif: Partial<UserNotification>) => void;
}

export default function Profile({ currentUser, targetUsername, onNavigateHome, onSendNotification }: ProfileProps) {
  const [profile, setProfile] = useState<UserStats | null>(null);
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending_sent' | 'pending_received' | 'friends' | 'following'>('none');
  const [history, setHistory] = useState<TypingRecord[]>([]);
  const [isReporting, setIsReporting] = useState(false);
  const [reportType, setReportType] = useState<'cheating' | 'offensive_username' | 'spam'>('cheating');
  const [reportReason, setReportReason] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const viewUsername = targetUsername || currentUser.username;
  const isOwnProfile = viewUsername.toLowerCase() === currentUser.username.toLowerCase();

  useEffect(() => {
    const loadProfileData = async () => {
      setIsLoading(true);
      try {
        // Query the profile metadata
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('username', '==', viewUsername));
        const userSnap = await getDocs(q);

        if (userSnap.empty) {
          setProfile(null);
          setIsLoading(false);
          return;
        }

        let userObj: UserStats | null = null;
        userSnap.forEach((doc) => {
          userObj = doc.data() as UserStats;
        });

        if (userObj) {
          setProfile(userObj);

          // Fetch historic typing tests for this user
          const recRef = collection(db, 'records');
          const recQ = query(recRef, where('userId', '==', (userObj as UserStats).uid));
          const recSnap = await getDocs(recQ);
          const recs: TypingRecord[] = [];
          recSnap.forEach((doc) => {
            recs.push(doc.data() as TypingRecord);
          });
          recs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setHistory(recs);

          // Get relationship status if not own profile
          if (!isOwnProfile) {
            const relDoc = await getDoc(doc(db, `users/${currentUser.uid}/friends`, (userObj as UserStats).uid));
            if (relDoc.exists()) {
              const relData = relDoc.data() as FriendRelation;
              setFriendStatus(relData.status);
            } else {
              setFriendStatus('none');
            }
          }
        }
      } catch (e) {
        console.warn('Failed to load profile details', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfileData();
  }, [viewUsername, currentUser.uid, isOwnProfile]);

  // Friend Operations
  const handleAddFriend = async () => {
    if (!profile) return;
    try {
      // 1. Write friendship status for client side user (pending_sent status)
      await setDoc(doc(db, `users/${currentUser.uid}/friends`, profile.uid), {
        userId: currentUser.uid,
        friendId: profile.uid,
        friendUsername: profile.username,
        friendCountry: profile.country,
        status: 'pending_sent',
        updatedAt: new Date().toISOString()
      });

      // 2. Write pending received status to peer user
      await setDoc(doc(db, `users/${profile.uid}/friends`, currentUser.uid), {
        userId: profile.uid,
        friendId: currentUser.uid,
        friendUsername: currentUser.username,
        friendCountry: currentUser.country,
        status: 'pending_received',
        updatedAt: new Date().toISOString()
      });

      // 3. Dispatch Notification
      if (onSendNotification) {
        onSendNotification({
          recipientId: profile.uid,
          senderId: currentUser.uid,
          senderName: currentUser.username,
          type: 'friend_request',
          status: 'unread'
        });
      }

      setFriendStatus('pending_sent');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/friends/${profile.uid}`);
    }
  };

  const handleRemoveOrRejectFriend = async () => {
    if (!profile) return;
    try {
      await deleteDoc(doc(db, `users/${currentUser.uid}/friends`, profile.uid));
      await deleteDoc(doc(db, `users/${profile.uid}/friends`, currentUser.uid));
      setFriendStatus('none');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${currentUser.uid}/friends/${profile.uid}`);
    }
  };

  const handleAcceptFriendRequest = async () => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, `users/${currentUser.uid}/friends`, profile.uid), { status: 'friends', updatedAt: new Date().toISOString() });
      await updateDoc(doc(db, `users/${profile.uid}/friends`, currentUser.uid), { status: 'friends', updatedAt: new Date().toISOString() });

      if (onSendNotification) {
        onSendNotification({
          recipientId: profile.uid,
          senderId: currentUser.uid,
          senderName: currentUser.username,
          type: 'friend_accept',
          status: 'unread'
        });
      }

      setFriendStatus('friends');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.uid}/friends/${profile.uid}`);
    }
  };

  const handleFollowUser = async () => {
    if (!profile) return;
    try {
      await setDoc(doc(db, `users/${currentUser.uid}/friends`, profile.uid), {
        userId: currentUser.uid,
        friendId: profile.uid,
        friendUsername: profile.username,
        friendCountry: profile.country,
        status: 'following',
        updatedAt: new Date().toISOString()
      });
      setFriendStatus('following');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/friends/${profile.uid}`);
    }
  };

  // Submit report to Owner Desk
  const handleSubmitReport = async () => {
    if (!profile) return;
    const reportId = `rep_${Date.now()}_${currentUser.uid.slice(0, 4)}`;
    const payload: ReportItem = {
      reportId,
      reporterId: currentUser.uid,
      reporterUsername: currentUser.username,
      reportedId: profile.uid,
      reportedUsername: profile.username,
      type: reportType,
      reason: reportReason,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, 'reports', reportId), payload);
      setReportSuccess(true);
      setTimeout(() => {
        setReportSuccess(false);
        setIsReporting(false);
        setReportReason('');
      }, 2000);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `reports/${reportId}`);
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-24">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-neutral-400 text-xs">Accessing profile indexes...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20 bg-black/40 border border-neutral-800 rounded-xl max-w-xl mx-auto">
        <User className="w-12 h-12 text-neutral-600 mx-auto mb-2 animate-pulse" />
        <p className="text-neutral-400 font-bold">Public profile not located</p>
        <p className="text-neutral-500 text-xs mt-1">Make sure the username spelling matches exactly.</p>
        <button
          onClick={onNavigateHome}
          className="mt-6 font-semibold bg-neutral-800 hover:bg-neutral-700 text-white px-4 py-2 rounded-xl text-xs transition"
        >
          Return to Arena
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Profile Header Block */}
      <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-6 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-emerald-950/40 border border-emerald-800 flex items-center justify-center text-emerald-400">
            <User className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-neutral-100">{profile.username}</h2>
              {profile.isBanned && (
                <span className="text-[10px] bg-rose-950/40 text-rose-400 px-2.5 py-0.5 rounded-full border border-rose-900/30 uppercase font-bold">
                  Banned
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5 font-medium">
              <Flag className="w-3.5 h-3.5" />
              <span>Region: {profile.country}</span>
              <span className="text-gray-600">•</span>
              <span>Level {profile.level} ({profile.xp} XP)</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        {!isOwnProfile && (
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Friend workflow button state machines */}
            {friendStatus === 'none' && (
              <button
                id="profile-add-friend-btn"
                onClick={handleAddFriend}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Friend</span>
              </button>
            )}

            {friendStatus === 'pending_sent' && (
              <button
                id="profile-pending-sent-btn"
                onClick={handleRemoveOrRejectFriend}
                className="bg-neutral-800 hover:bg-neutral-700 text-stone-200 font-semibold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5"
              >
                <span>Request Pending</span>
              </button>
            )}

            {friendStatus === 'pending_received' && (
              <div className="flex gap-1.5">
                <button
                  id="profile-accept-btn"
                  onClick={handleAcceptFriendRequest}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition"
                >
                  Accept
                </button>
                <button
                  id="profile-reject-btn"
                  onClick={handleRemoveOrRejectFriend}
                  className="bg-neutral-850 hover:bg-neutral-800 text-gray-400 hover:text-white text-xs px-3.5 py-2 rounded-xl transition"
                >
                  Reject
                </button>
              </div>
            )}

            {friendStatus === 'friends' && (
              <button
                id="profile-unfriend-btn"
                onClick={handleRemoveOrRejectFriend}
                className="flex items-center gap-1.5 bg-rose-950/20 hover:bg-rose-950/50 text-rose-400 border border-rose-900/30 font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                <UserMinus className="w-3.5 h-3.5" />
                <span>Unfriend</span>
              </button>
            )}

            {/* Follow/Unfollow controls */}
            {friendStatus === 'none' && (
              <button
                id="profile-follow-btn"
                onClick={handleFollowUser}
                className="bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Follow User
              </button>
            )}

            {friendStatus === 'following' && (
              <button
                id="profile-unfollow-btn"
                onClick={handleRemoveOrRejectFriend}
                className="bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Unfollow
              </button>
            )}

            {/* Warn/Report Trigger link */}
            <button
              id="profile-report-trigger-btn"
              onClick={() => setIsReporting(!isReporting)}
              className="flex items-center justify-center p-2.5 rounded-xl border border-neutral-800 text-gray-500 hover:text-rose-400 hover:bg-rose-950/10 transition"
              title="Report User Profile"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Report submission panel overlay drawer */}
      {isReporting && (
        <div className="bg-rose-950/10 border border-rose-900/40 rounded-xl p-5 space-y-4 shadow animate-fadeIn">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-semibold text-sm">Submit Abuse Report</h3>
          </div>

          {reportSuccess ? (
            <p className="text-xs text-rose-400 font-semibold flex items-center gap-1.5 py-2">
              <ShieldCheck className="w-4 h-4 fill-rose-900/10" />
              Report dispatched successfully to Typeverse security team. Thank you!
            </p>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-neutral-400 block mb-1">Violation Category</label>
                <select
                  value={reportType}
                  onChange={(e: any) => setReportType(e.target.value)}
                  className="bg-neutral-900 text-neutral-200 border border-neutral-800 outline-none rounded-lg text-xs p-2.5 w-full md:w-60"
                >
                  <option value="cheating">Cheating (Macros, bots, emulation)</option>
                  <option value="offensive_username">Offensive Username</option>
                  <option value="spam">Spam / Flooding</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-neutral-400 block mb-1">Explanation / Logs</label>
                <textarea
                  rows={2}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Provide precise indicators of misconduct (WPM speed jumps, rhythm consistency analysis proof...)"
                  className="w-full bg-neutral-900 text-neutral-200 border border-neutral-800 outline-none rounded-lg text-xs p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  onClick={() => setIsReporting(false)}
                  className="bg-neutral-900 border border-neutral-800 text-neutral-400 text-xs px-4 py-2 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  id="profile-report-sub-btn"
                  onClick={handleSubmitReport}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs px-4 py-2 rounded-lg transition"
                >
                  File Complaint
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Statistics layout panel */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Streak', value: `${profile.streak} Days` },
          { label: 'Highest Speed', value: `${profile.bestWpm} WPM` },
          { label: 'Average Rate', value: `${profile.avgWpm} WPM` },
          { label: 'Sessions Keyed', value: `${profile.gamesPlayed}` }
        ].map((stat, sIdx) => (
          <div key={sIdx} className="bg-black/35 border border-neutral-800 p-4 rounded-xl text-center">
            <span className="text-[10px] text-gray-500 uppercase font-semibold block tracking-wider">{stat.label}</span>
            <span className="text-xl font-extrabold text-neutral-100 font-mono mt-1.5 block">{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Heatmaps Display Section */}
      <Heatmaps keyboardHeatmap={profile.keyboardHeatmap} activityLog={profile.activityLog} />

      {/* Historic Records */}
      <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 shadow">
        <h3 className="font-semibold text-neutral-200 text-sm mb-4 border-b border-neutral-900 pb-3">Historic Writing Index</h3>
        {history.length === 0 ? (
          <p className="text-xs text-neutral-500 py-6 text-center">No writing sessions logged on this profile yet.</p>
        ) : (
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {history.map((rec) => (
              <div
                key={rec.recordId}
                className="flex items-center justify-between border border-neutral-900 hover:border-neutral-800 bg-black/10 hover:bg-black/20 px-4 py-3 rounded-xl transition"
              >
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-neutral-300 font-mono">{rec.duration}s Session</span>
                  <p className="text-[10px] text-gray-500">
                    {new Date(rec.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <span className="text-[9px] text-gray-500 block">WPM</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">{rec.wpm}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-gray-500 block">Accuracy</span>
                    <span className="text-sm font-bold text-neutral-300 font-mono">{rec.accuracy}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
