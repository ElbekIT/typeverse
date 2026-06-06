/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, Swords, User, Terminal, Bell, LogOut, Check } from 'lucide-react';
import { UserProfile, SystemNotification } from '../types';
import { localStore } from '../lib/firebase';

interface HeaderProps {
  currentUser: UserProfile;
  currentView: string;
  onNavigate: (view: string) => void;
  onLogout: () => void;
}

export default function Header({ currentUser, currentView, onNavigate, onLogout }: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Dynamic fetch alerts
  const notifications: SystemNotification[] = localStore.getNotifications(currentUser.uid);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkRead = () => {
    localStore.markNotificationsRead(currentUser.uid);
    setShowNotifications(false);
  };

  return (
    <header className="w-full bg-slate-950 border-b border-slate-900 sticky top-0 z-50 font-sans">
      <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between">
        {/* Brand logo */}
        <div 
          className="flex items-center gap-2.5 cursor-pointer select-none group"
          onClick={() => onNavigate('practice')}
        >
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-mono font-black text-slate-950 text-lg tracking-tighter shadow-md shadow-emerald-500/10 group-hover:scale-105 transition-transform">
            TV
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wider uppercase text-slate-100 group-hover:text-emerald-400 transition-colors">
              TYPEVERSE
            </h1>
            <p className="text-[9px] text-slate-500 font-mono tracking-widest leading-none">UZBEKISTAN</p>
          </div>
        </div>

        {/* Dynamic navigation links */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { id: 'practice', label: 'Practice', icon: Award },
            { id: 'battles', label: 'Multiplayer Battles', icon: Swords },
            { id: 'leaderboards', label: 'Leaderboards', icon: Award },
            { id: 'profile', label: 'Profile', icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                id={`nav-link-${item.id}`}
                onClick={() => onNavigate(item.id)}
                className={`py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-slate-900 text-emerald-400 font-black border border-slate-800'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}

          {/* Conditional Admin Owner panel button */}
          {currentUser.role === 'ROLE_OWNER' && (
            <button
              id="nav-link-owner"
              onClick={() => onNavigate('owner')}
              className={`py-2 px-4 rounded-xl text-xs font-bold font-mono uppercase flex items-center gap-2 transition-all ${
                currentView === 'owner'
                  ? 'bg-amber-400/10 text-amber-400 border border-amber-400/25 font-black'
                  : 'text-slate-500 hover:text-amber-400 hover:bg-amber-400/5'
              }`}
            >
              <Terminal className="h-4 w-4" />
              Owner Cockpit
            </button>
          )}
        </nav>

        {/* User parameters & Log out */}
        <div className="flex items-center gap-4">
          {/* Notifications bell */}
          <div className="relative">
            <button
              id="btn-notifications-bell"
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 bg-slate-900 border border-slate-850 hover:border-slate-800 text-slate-400 rounded-xl relative"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 text-[10px] text-white font-mono font-black flex items-center justify-center rounded-full border border-slate-950 animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification drop-down panel */}
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-4 space-y-3 z-50 text-xs text-slate-300"
                >
                  <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                    <span className="font-bold uppercase tracking-wider">Mailbox Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        id="btn-mark-all-read"
                        onClick={handleMarkRead}
                        className="text-[10px] font-bold text-emerald-400 flex items-center gap-1.5"
                      >
                        <Check className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.map(n => (
                      <div key={n.id} className={`p-3 bg-slate-950 rounded-xl border ${n.read ? 'border-transparent opacity-60' : 'border-slate-850'}`}>
                        <div className="flex justify-between font-mono text-[9px] text-slate-500 mb-0.5">
                          <span>{n.type.toUpperCase()}</span>
                          <span>Just now</span>
                        </div>
                        <span className="font-bold text-slate-200 block text-xs leading-tight mb-0.5">{n.title}</span>
                        <p className="text-slate-400 leading-normal">{n.message}</p>
                      </div>
                    ))}

                    {notifications.length === 0 && (
                      <div className="py-8 text-center text-slate-500 italic font-mono text-[10px]">
                        Mailbox envelope completely clean.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-3 pl-2 border-l border-slate-900">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-200">{currentUser.username}</p>
              <p className="text-[10px] font-mono font-semibold text-slate-500">LEVEL {currentUser.level || 1}</p>
            </div>
            
            <button
              id="btn-nav-to-profile"
              onClick={() => onNavigate('profile')}
              className="p-0.5 rounded-full border border-slate-900 hover:border-emerald-500/80 transition-all cursor-pointer"
            >
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.username}
                className="h-9 w-9 rounded-full object-cover"
              />
            </button>

            <button
              id="btn-logout"
              onClick={onLogout}
              className="p-2.5 bg-slate-900 border border-slate-850 hover:border-rose-950 hover:text-rose-400 text-slate-500 rounded-xl transition-all cursor-pointer"
              title="Log out of session"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
