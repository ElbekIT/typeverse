/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Friend, FriendRequest, UserProfile } from '../../types';
import { UserPlus, UserMinus, Check, X, ShieldAlert, Heart, Users } from 'lucide-react';

interface FriendSystemProps {
  friends: Friend[];
  pendingRequests: FriendRequest[];
  onSendRequest: (targetUsername: string) => Promise<void>;
  onAcceptRequest: (reqId: string) => Promise<void>;
  onRejectRequest: (reqId: string) => Promise<void>;
  onRemoveFriend: (friendId: string) => Promise<void>;
  currentUser: UserProfile;
}

export const FriendSystem: React.FC<FriendSystemProps> = ({
  friends,
  pendingRequests,
  onSendRequest,
  onAcceptRequest,
  onRejectRequest,
  onRemoveFriend,
  currentUser
}) => {
  const [usernameInput, setUsernameInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    if (!usernameInput.trim()) return;

    if (usernameInput === currentUser.username) {
      setErrorMessage("No self-requests! Try practicing with friends.");
      return;
    }

    try {
      setSubmitting(true);
      await onSendRequest(usernameInput.trim());
      setSuccessMessage(`Friend invitation dispatched to "${usernameInput}"!`);
      setUsernameInput('');
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to dispatch friend invitation. Do they exist?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 p-1 text-left" id="friend-system-wrapper">
      {/* Left panel: Add friend form & Requests queue */}
      <div className="md:col-span-1 space-y-6">
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-400" />
            Connect With Friends
          </h3>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Enter any registered TYPEVERSE user's username to invite them to battles and track speed scores!
          </p>

          <form onSubmit={handleAddSubmit} className="space-y-3">
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Friend's username"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 text-xs font-mono focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 text-white font-bold text-xs py-2 rounded-xl transition"
            >
              {submitting ? 'DISPATCHING...' : 'DISPATCH REQUEST'}
            </button>
          </form>

          {errorMessage && (
            <div className="bg-red-950/20 text-red-400 border border-red-900/10 p-2.5 rounded-xl text-[10px] leading-tight flex gap-1.5 items-center">
              <ShieldAlert className="w-4 h-4" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="bg-green-950/20 text-green-400 border border-green-900/10 p-2.5 rounded-xl text-[10px] leading-tight flex gap-1.5 items-center">
              <Check className="w-4 h-4" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>

        {/* Pending Invitations list */}
        <div className="bg-slate-900/50 border border-slate-800 p-5 rounded-2xl shadow-xl space-y-4">
          <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-850 pb-2">
            Pending Requests ({pendingRequests.length})
          </h3>

          {pendingRequests.length === 0 ? (
            <span className="text-[10px] text-slate-500 italic block py-4 text-center">No pending invitations.</span>
          ) : (
            <div className="divide-y divide-slate-850 space-y-2">
              {pendingRequests.map((req) => {
                const isIncoming = req.receiverId === currentUser.uid;
                return (
                  <div key={req.id} className="pt-2 flex items-center justify-between gap-2.5">
                    <div className="min-w-0 text-left">
                      <span className="text-xs font-bold text-slate-200 block truncate leading-tight">
                        {isIncoming ? req.senderUsername : req.receiverUsername}
                      </span>
                      <span className="text-[9px] text-slate-500 block">
                        {isIncoming ? 'Wants to connect' : 'Awaiting confirmation'}
                      </span>
                    </div>

                    {isIncoming ? (
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          onClick={() => onAcceptRequest(req.id)}
                          className="p-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 transition"
                          title="Accept Request"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onRejectRequest(req.id)}
                          className="p-1.5 rounded-lg bg-slate-850 hover:bg-rose-950 hover:text-rose-450 border border-slate-700 transition"
                          title="Reject Request"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[9px] text-indigo-400 border border-indigo-500/20 bg-indigo-500/5 px-2 py-0.5 rounded-lg shrink-0">
                        OUTGOING
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right panel: Friends List & Online indicators */}
      <div className="md:col-span-2 bg-slate-900/50 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between min-h-[400px]">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Friends Directory ({friends.length})
            </h3>
            <span className="text-slate-500 text-[10px] font-mono leading-none">REAL-TIME SYNCED</span>
          </div>

          {friends.length === 0 ? (
            <div className="py-16 text-center space-y-2 border border-dashed border-slate-850 rounded-2xl">
              <Users className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-medium">Bonds have not been forged yet</p>
              <p className="text-[10px] text-slate-500 max-w-xs mx-auto">Invite friends to view speed records, challenge them in battle lobbies, and unlock streaks together.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {friends.map((friend) => (
                <div
                  key={friend.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-800/80 bg-slate-950/40 hover:border-slate-750 hover:bg-slate-950 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-indigo-500/10 text-xs font-bold text-indigo-400 border border-indigo-500/25 flex items-center justify-center shrink-0">
                      {friend.friendAvatar && friend.friendAvatar.length > 5 ? (
                        <img src={friend.friendAvatar} alt="preview" className="w-full h-full object-cover rounded-lg" referrerPolicy="referrer" />
                      ) : (
                        friend.friendUsername.substring(0,2).toUpperCase()
                      )}
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-200 block truncate">{friend.friendUsername}</span>
                      <span className="text-[10px] text-slate-500 flex items-center gap-1">
                        🌍 {friend.friendCountry || 'Global'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onRemoveFriend(friend.friendId)}
                      className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/30 transition-all shrink-0"
                      title="Disconnect Friend"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Follow/Streaks footer block */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500 mt-6">
          <span className="flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            Support fellow typists in Uzbek rankings
          </span>
          <span>Bilateral security checks applied</span>
        </div>
      </div>
    </div>
  );
};
