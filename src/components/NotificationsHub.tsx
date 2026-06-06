import React, { useState, useEffect } from 'react';
import { Bell, UserCheck, ShieldAlert, Wifi, PlusCircle, Trash, CheckSquare, Sparkles } from 'lucide-react';
import { db, doc, updateDoc, deleteDoc, onSnapshot, collection, query, where, OperationType, handleFirestoreError, setDoc } from '../firebase';
import { UserNotification, FriendRelation, UserStats } from '../types';

interface NotificationsHubProps {
  currentUser: UserStats;
  onViewProfile: (username: string) => void;
}

export default function NotificationsHub({ currentUser, onViewProfile }: NotificationsHubProps) {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [friendsList, setFriendsList] = useState<FriendRelation[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Monitor notifications matching recipientId
  useEffect(() => {
    const q = query(
      collection(db, 'notifications'),
      where('recipientId', '==', currentUser.uid)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const list: UserNotification[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as UserNotification);
      });
      // Sort newest first
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setNotifications(list);
    }, (err) => {
      console.warn("Notifications listener error", err);
    });

    return () => unsub();
  }, [currentUser.uid]);

  // Monitor user's Friends lists
  useEffect(() => {
    const q = collection(db, `users/${currentUser.uid}/friends`);
    const unsub = onSnapshot(q, (snapshot) => {
      const list: FriendRelation[] = [];
      snapshot.forEach((doc) => {
        list.push(doc.data() as FriendRelation);
      });
      setFriendsList(list);
    }, (err) => {
      console.warn("Friends listener error", err);
    });

    return () => unsub();
  }, [currentUser.uid]);

  // Handle Mark Single read
  const handleMarkAsRead = async (notif: UserNotification) => {
    try {
      await updateDoc(doc(db, 'notifications', notif.notificationId), {
        status: 'read'
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `notifications/${notif.notificationId}`);
    }
  };

  // Delete notification
  const handleDeleteNotif = async (notif: UserNotification) => {
    try {
      await deleteDoc(doc(db, 'notifications', notif.notificationId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `notifications/${notif.notificationId}`);
    }
  };

  // Accept Friend request arriving as notification
  const handleAcceptFriendNotif = async (notif: UserNotification) => {
    try {
      // Approve relationship status
      await updateDoc(doc(db, `users/${currentUser.uid}/friends`, notif.senderId), {
        status: 'friends',
        updatedAt: new Date().toISOString()
      });
      await updateDoc(doc(db, `users/${notif.senderId}/friends`, currentUser.uid), {
        status: 'friends',
        updatedAt: new Date().toISOString()
      });

      // Erase request notification
      await deleteDoc(doc(db, 'notifications', notif.notificationId));

      // Dispatch friend accepted notifications conversely
      const inverseId = `not_${Date.now()}`;
      await setDoc(doc(db, 'notifications', inverseId), {
        notificationId: inverseId,
        recipientId: notif.senderId,
        senderId: currentUser.uid,
        senderName: currentUser.username,
        type: 'friend_accept',
        status: 'unread',
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn("Approving friendship through alerts space failed", e);
    }
  };

  const getUnreadCount = () => {
    return notifications.filter(n => n.status === 'unread').length;
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-4.5">
        {/* Friends Panel Trigger toggle links */}
        <div className="text-right hidden sm:block">
          <span className="text-[10px] text-gray-400 font-mono block">Mutual Friends</span>
          <span className="text-xs text-neutral-100 font-bold font-mono">
            {friendsList.filter(f => f.status === 'friends').length} Typists
          </span>
        </div>

        {/* Realtime Notif Alert Bell */}
        <button
          id="alerts-bell-trigger"
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-gray-300 hover:text-white transition cursor-pointer"
        >
          <Bell className="w-5 h-5" />
          {getUnreadCount() > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-black text-[10px] font-extrabold flex items-center justify-center rounded-full border-2 border-neutral-950 animate-pulse">
              {getUnreadCount()}
            </span>
          )}
        </button>
      </div>

      {/* Dropdown panel overlay card */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 md:w-96 bg-neutral-950 border border-neutral-800 rounded-xl shadow-2xl z-50 p-4.5 space-y-4 text-xs font-sans animate-fadeIn">
          {/* Section 1: Notifications list */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-neutral-900 pb-2">
              <span className="font-extrabold text-neutral-200 tracking-wider">ALERT FEED</span>
              {notifications.length > 0 && (
                <span className="text-[10px] text-gray-500 uppercase">{notifications.length} alerts saved</span>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-gray-500 text-center py-4 italic">No alerts recorded.</p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {notifications.map((notif) => (
                  <div
                    key={notif.notificationId}
                    className={`p-3.5 rounded-xl border transition ${
                      notif.status === 'unread'
                        ? 'bg-emerald-950/15 border-emerald-900/40'
                        : 'bg-black/20 border-neutral-900/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="space-y-1">
                        {/* Render alerts depending on class type */}
                        {notif.type === 'friend_request' && (
                          <p className="text-neutral-200 text-xs font-medium">
                            <span className="font-extrabold text-emerald-400 cursor-pointer" onClick={() => onViewProfile(notif.senderName)}>
                              {notif.senderName}
                            </span>{' '}
                            sent you a friend request.
                          </p>
                        )}

                        {notif.type === 'friend_accept' && (
                          <p className="text-neutral-200 text-xs font-medium">
                            Request accepted! You are now friends with{' '}
                            <span className="font-bold text-gray-100 cursor-pointer" onClick={() => onViewProfile(notif.senderName)}>
                              {notif.senderName}
                            </span>.
                          </p>
                        )}

                        {notif.type === 'badge_earned' || notif.type === 'achievement' && (
                          <p className="text-neutral-200 text-xs font-medium flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>Congratulations! Achievement Unlocked: Elite Speed Typist tier!</span>
                          </p>
                        )}

                        {notif.type === 'warning' && (
                          <p className="text-rose-400 text-xs font-semibold flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>System Security Warning: Possible macros activity flags locked...</span>
                          </p>
                        )}

                        {/* Interactive triggers */}
                        {notif.type === 'friend_request' && notif.status === 'unread' && (
                          <div className="flex gap-2.5 mt-2">
                            <button
                              id={`alert-approve-btn-${notif.notificationId}`}
                              onClick={() => handleAcceptFriendNotif(notif)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px] px-3.5 py-1.5 rounded-lg cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              id={`alert-dismiss-btn-${notif.notificationId}`}
                              onClick={() => handleDeleteNotif(notif)}
                              className="bg-neutral-800 hover:bg-neutral-700 text-stone-300 text-[10px] px-3.5 py-1.5 rounded-lg cursor-pointer"
                            >
                              Ignore
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {notif.status === 'unread' && (
                          <button
                            onClick={() => handleMarkAsRead(notif)}
                            className="p-1 hover:text-white text-stone-500 transition"
                            title="Mark as read"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteNotif(notif)}
                          className="p-1 text-stone-500 hover:text-rose-400 transition"
                          title="Erase"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Interactive relations friends checklist */}
          <div className="space-y-2 border-t border-neutral-900 pt-3">
            <span className="font-extrabold text-neutral-200 tracking-wider block uppercase">MUTUAL NETWORK</span>
            {friendsList.length === 0 ? (
              <p className="text-stone-500 py-2 italic text-left">Your friends directory is currently empty.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {friendsList.map((peer) => (
                  <div
                    key={peer.friendId}
                    className="flex justify-between items-center bg-black/35 border border-neutral-900/40 px-3 py-2 rounded-lg"
                  >
                    <div>
                      <p className="font-bold text-gray-200 cursor-pointer hover:text-emerald-400" onClick={() => onViewProfile(peer.friendUsername)}>
                        {peer.friendUsername}
                      </p>
                      <span className="text-[9px] text-neutral-500 capitalize">{peer.status}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                      <span>{peer.friendCountry}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
