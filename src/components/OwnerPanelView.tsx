/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Users, AlertTriangle, ShieldCheck, Megaphone, Terminal, BarChart4, Search, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { UserProfile, SystemNotification, AntiCheatLog } from '../types';
import { localStore } from '../lib/firebase';

interface OwnerPanelViewProps {
  currentUser: UserProfile;
}

export default function OwnerPanelView({ currentUser }: OwnerPanelViewProps) {
  const [activeTab, setActiveTab] = useState<'users' | 'cheats' | 'announcements' | 'stats'>('users');
  const [userSearchText, setUserSearchText] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  // Announcement System states
  const [announcementMsg, setAnnouncementMsg] = useState('');
  const [announcementsList, setAnnouncementsList] = useState<Array<{ id: string, msg: string, time: string }>>([
    { id: '1', msg: 'Typeverse Uzbekistan region tournaments have launched! Compete hard!', time: new Date().toISOString() }
  ]);

  // Site maintenance states
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Moderate parameters state
  const [warnReason, setWarnReason] = useState('');
  const [banReason, setBanReason] = useState('');

  // Reload action state to trigger updates
  const [reloader, setReloader] = useState(0);

  // Security Gate: Ensure client-side access is gated
  if (currentUser.role !== 'ROLE_OWNER') {
    return (
      <div className="p-8 text-center bg-slate-900 rounded-2xl border border-rose-500/20 text-rose-400 space-y-3 font-sans">
        <Shield className="h-12 w-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold">Access Denied</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Security validation failed. Your credentials are not authorized to view the administrative control cockpit.
        </p>
      </div>
    );
  }

  const filteredUsersList = useMemo(() => {
    const list = localStore.getAllUsers();
    if (!userSearchText.trim()) return list;
    return list.filter(u => u.username.toLowerCase().includes(userSearchText.toLowerCase().trim()));
  }, [userSearchText, reloader]);

  const antiCheatLogs: AntiCheatLog[] = useMemo(() => {
    return localStore.getCheatLogs() as any;
  }, [reloader]);

  const handleCreateAnnouncement = () => {
    if (!announcementMsg.trim()) return;
    const newAnn = {
      id: 'ann_' + Date.now(),
      msg: announcementMsg.trim(),
      time: new Date().toLocaleTimeString()
    };
    setAnnouncementsList(prev => [newAnn, ...prev]);
    setAnnouncementMsg('');

    // Push announcements to all users via global mailbox triggers
    localStore.getAllUsers().forEach(u => {
      localStore.addNotification({
        id: 'ann_notif_' + Date.now(),
        recipientUid: u.uid,
        type: 'tournament_event',
        title: 'Global Announcement',
        message: newAnn.msg,
        createdAt: new Date().toISOString(),
        read: false
      });
    });
  };

  const handleWarnUser = (user: UserProfile) => {
    if (!warnReason.trim()) return;
    
    const count = (user.warningCount || 0) + 1;
    const updated: UserProfile = {
      ...user,
      warningCount: count,
      warnings: [...(user.warnings || []), {
        id: 'warn_' + Date.now(),
        reason: warnReason.trim(),
        timestamp: new Date().toISOString()
      }]
    };

    localStore.saveUser(updated);
    
    // Send immediate warning notification to the targeted user
    localStore.addNotification({
      id: 'warn_notif_' + Date.now(),
      recipientUid: user.uid,
      type: 'warning',
      title: `Official Admin Warning #${count}`,
      message: `Your account has been cautioned for: "${warnReason.trim()}". Further action will result in suspension.`,
      createdAt: new Date().toISOString(),
      read: false
    });

    setSelectedUser(updated);
    setWarnReason('');
    setReloader(prev => prev + 1);
  };

  const handleBanUser = (user: UserProfile) => {
    if (!banReason.trim()) return;
    
    const updated: UserProfile = {
      ...user,
      isBanned: true,
      banReason: banReason.trim(),
      bannedAt: new Date().toISOString()
    };

    localStore.saveUser(updated);
    setSelectedUser(updated);
    setBanReason('');
    setReloader(prev => prev + 1);
  };

  const handleUnbanUser = (user: UserProfile) => {
    const updated: UserProfile = {
      ...user,
      isBanned: false,
      banReason: undefined,
      bannedAt: undefined
    };

    localStore.saveUser(updated);
    setSelectedUser(updated);
    setReloader(prev => prev + 1);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 font-sans text-slate-200">
      {/* Sidebar cockpit controls navigation */}
      <div className="md:col-span-1 p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="h-5 w-5 text-emerald-400" />
          <span className="text-sm font-semibold uppercase tracking-wider font-mono">Operations Cockpit</span>
        </div>

        <div className="flex flex-col gap-1 text-xs">
          {[
            { id: 'users', label: 'Moderate Users', icon: Users },
            { id: 'cheats', label: 'Anti-Cheat Telemetry', icon: Shield },
            { id: 'announcements', label: 'Broadcaster Node', icon: Megaphone },
            { id: 'stats', label: 'Telemetry Graphs', icon: BarChart4 }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                id={`owner-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-3 rounded-lg flex items-center gap-2.5 transition-all w-full text-left font-semibold ${
                  activeTab === tab.id
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/15'
                    : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Maintenance mode switch */}
        <div className="pt-4 border-t border-slate-850 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-300">
            <span>Maintenance protocol:</span>
            <button
              id="btn-maintenance-toggle"
              onClick={() => setMaintenanceMode(!maintenanceMode)}
              className="hover:text-emerald-400"
            >
              {maintenanceMode ? (
                <ToggleRight className="h-6 w-6 text-emerald-400" />
              ) : (
                <ToggleLeft className="h-6 w-6 text-slate-500" />
              )}
            </button>
          </div>
          <p className="text-[10px] text-slate-500 italic uppercase">
            {maintenanceMode ? 'SITE UNDER MAINTENANCE BLOCK' : 'PRODUCTION LIVE STANDARD ROUTE'}
          </p>
        </div>
      </div>

      {/* Main operational area */}
      <div className="md:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-6 min-h-[400px]">
        <AnimatePresence mode="wait">
          {activeTab === 'users' && (
            <motion.div
              id="owner-moderate-users"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-0.5">
                  <h2 className="text-base font-bold font-sans">Active User Directory</h2>
                  <p className="text-xs text-slate-500">Query or moderate registrants and warning status logs.</p>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    id="owner-search-users"
                    type="text"
                    value={userSearchText}
                    onChange={(e) => setUserSearchText(e.target.value)}
                    placeholder="Search username..."
                    className="pl-9 pr-4 py-2 bg-slate-950 border border-slate-850 focus:border-emerald-500 rounded-xl outline-none text-xs text-slate-300 placeholder-slate-600 font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
                {/* Users list box */}
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {filteredUsersList.map(user => (
                    <button
                      key={user.uid}
                      id={`user-selector-${user.username}`}
                      onClick={() => setSelectedUser(user)}
                      className={`w-full text-left p-3 border rounded-xl flex items-center justify-between transition-colors ${
                        selectedUser?.uid === user.uid 
                          ? 'bg-slate-950 border-emerald-500/80' 
                          : 'bg-slate-950/40 border-slate-850 hover:border-slate-805'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <img src={user.avatarUrl} className="h-8 w-8 rounded-full object-cover" />
                        <div>
                          <p className="text-xs font-bold text-slate-200">{user.username}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {user.isBanned && (
                          <span className="text-[9px] py-0.5 px-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-md font-mono font-bold">
                            Banned
                          </span>
                        )}
                        {user.warningCount > 0 && (
                          <span className="text-[9px] py-0.5 px-2 bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded-md font-mono font-bold">
                            {user.warningCount} Warnings
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Moderate detail card */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850">
                  {selectedUser ? (
                    <div className="space-y-4">
                      {/* Avatar header card */}
                      <div className="flex items-center gap-3">
                        <img src={selectedUser.avatarUrl} className="h-12 w-12 rounded-full object-cover border-2 border-slate-800" />
                        <div>
                          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                            {selectedUser.username}
                            <span className="text-[9px] py-0.5 px-1.5 bg-slate-850 rounded-md text-slate-500">
                              Lvl {selectedUser.level}
                            </span>
                          </h3>
                          <p className="text-xs text-slate-500">{selectedUser.email}</p>
                        </div>
                      </div>

                      {/* Display Warning logs list */}
                      <div className="space-y-1 pt-2">
                        <span className="text-[10px] uppercase font-mono text-slate-500 font-bold">Warning Log history</span>
                        <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1">
                          {selectedUser.warnings && selectedUser.warnings.length > 0 ? (
                            selectedUser.warnings.map(w => (
                              <div key={w.id} className="p-2 border border-slate-850 bg-slate-900/60 rounded-lg text-[10px]">
                                <div className="flex justify-between font-mono text-slate-500">
                                  <span>WARN STATE alert</span>
                                  <span>{new Date(w.timestamp).toLocaleDateString()}</span>
                                </div>
                                <p className="text-slate-300 mt-0.5">"{w.reason}"</p>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-slate-600 font-mono italic">No offenses recorded for user</p>
                          )}
                        </div>
                      </div>

                      {/* User panel interactions */}
                      <div className="space-y-4 pt-2 border-t border-slate-850">
                        {selectedUser.isBanned ? (
                          <div className="space-y-2">
                            <div className="p-3 bg-rose-500/10 border border-rose-500/15 text-[10px] rounded-xl text-rose-400 space-y-1 leading-normal">
                              <span className="font-bold uppercase tracking-wider block">BANNED STATE SUMMARY</span>
                              <p>Suspended for: "{selectedUser.banReason || 'Unspecified breach'}"</p>
                            </div>
                            <button
                              id="btn-owner-unban"
                              onClick={() => handleUnbanUser(selectedUser)}
                              className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5"
                            >
                              <ShieldCheck className="h-4 w-4" />
                              Unban User Key
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3.5">
                            {/* Warn layout fields */}
                            <div className="flex gap-2">
                              <input
                                id="owner-warn-reason"
                                type="text"
                                value={warnReason}
                                onChange={(e) => setWarnReason(e.target.value)}
                                placeholder="Issue warning reason..."
                                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs outline-none text-slate-100 placeholder-slate-600 focus:border-yellow-500/50"
                              />
                              <button
                                id="btn-owner-warn"
                                onClick={() => handleWarnUser(selectedUser)}
                                className="px-3 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold text-xs rounded-lg"
                              >
                                Warn
                              </button>
                            </div>

                            {/* Ban layout fields */}
                            <div className="flex gap-2">
                              <input
                                id="owner-ban-reason"
                                type="text"
                                value={banReason}
                                onChange={(e) => setBanReason(e.target.value)}
                                placeholder="Ban reason..."
                                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs outline-none text-slate-100 placeholder-slate-600 focus:border-rose-500/50"
                              />
                              <button
                                id="btn-owner-ban"
                                onClick={() => handleBanUser(selectedUser)}
                                className="px-3 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs rounded-lg"
                              >
                                Ban
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="py-20 text-center font-mono text-xs text-slate-600 italic">
                      Pick a user from directory to execute moderation actions
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'cheats' && (
            <motion.div
              id="owner-cheats-telemetry"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-5"
            >
              <div className="space-y-0.5">
                <h2 className="text-base font-bold font-sans">Anti-Cheat Cognitive Logs</h2>
                <p className="text-xs text-slate-500">Uncovers automated injectors, macros, and speed bots.</p>
              </div>

              <div className="bg-slate-950 border border-slate-850 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-850">
                        <th className="py-3 px-4 font-semibold">User</th>
                        <th className="py-3 px-4 font-semibold text-center">Stats (WPM / Acc)</th>
                        <th className="py-3 px-4 font-semibold text-center">Cadence stdDev</th>
                        <th className="py-3 px-4 font-semibold">Flagged cause</th>
                        <th className="py-3 px-4 font-semibold text-center">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/60">
                      {antiCheatLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-900/50">
                          <td className="py-3.5 px-4 font-semibold text-slate-200">{log.username}</td>
                          <td className="py-3.5 px-4 text-center font-bold text-rose-400">
                            {log.testWpm} WPM / {log.testAccuracy}%
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-300">
                            {log.keyDelaysStdDev}ms
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 max-w-sm truncate text-xs font-semibold">
                            "{log.reason}"
                          </td>
                          <td className="py-3.5 px-4 text-center text-slate-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))}

                      {antiCheatLogs.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-xs text-slate-600">
                            No telemetry logs flagged. System operating clean.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'announcements' && (
            <motion.div
              id="owner-announcements"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="space-y-0.5">
                <h2 className="text-base font-bold font-sans">Global Announcement Broadcaster</h2>
                <p className="text-xs text-slate-500">Post system bulletins directly inside all online user mailboxes.</p>
              </div>

              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-850 space-y-4">
                <textarea
                  id="announcement-text"
                  value={announcementMsg}
                  onChange={(e) => setAnnouncementMsg(e.target.value)}
                  placeholder="Enter system announcement text..."
                  rows={3}
                  className="w-full p-4 bg-slate-900 border border-slate-800 rounded-xl outline-none text-xs text-slate-200 placeholder-slate-600 focus:border-emerald-500 font-sans leading-normal"
                />
                
                <button
                  id="btn-owner-broadcast"
                  onClick={handleCreateAnnouncement}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider rounded-xl flex items-center gap-1.5"
                >
                  <Megaphone className="h-4 w-4" />
                  Broadcast Bulletin
                </button>
              </div>

              <div className="space-y-3 pt-2">
                <h3 className="text-xs uppercase font-mono text-slate-400 tracking-wider">Broadcast history</h3>
                <div className="space-y-2">
                  {announcementsList.map(a => (
                    <div key={a.id} className="p-4 border border-slate-850 bg-slate-950/40 rounded-xl flex items-start gap-3">
                      <Megaphone className="h-5 w-5 text-emerald-400 mt-0.5" />
                      <div className="space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                          <span>SYSTEM bulletin alert</span>
                          <span>{a.time}</span>
                        </div>
                        <p className="text-slate-300 text-xs">"{a.msg}"</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'stats' && (
            <motion.div
              id="owner-stats-telemetry"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="space-y-0.5">
                <h2 className="text-base font-bold font-sans">System Diagnostics & Country Statistics</h2>
                <p className="text-xs text-slate-500 font-sans">Geographic breakdown of active registrations.</p>
              </div>

              {/* Grid with statistics tables */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-2">
                <div className="p-5 bg-slate-950 border border-slate-850 rounded-2xl space-y-4">
                  <span className="text-xs uppercase font-mono text-slate-400 font-bold block">Country distribution:</span>
                  <div className="divide-y divide-slate-850/50 font-mono text-xs">
                    {[
                      { flag: '🇺🇿', name: 'Uzbekistan', count: 420 },
                      { flag: '🇹🇷', name: 'Turkey', count: 184 },
                      { flag: '🇰🇿', name: 'Kazakhstan', count: 95 },
                      { flag: '🇷🇺', name: 'Russia', count: 48 },
                      { flag: '🌐', name: 'Other', count: 24 }
                    ].map(country => (
                      <div key={country.name} className="py-2.5 flex justify-between items-center text-slate-300">
                        <div className="flex items-center gap-2">
                          <span>{country.flag}</span>
                          <span>{country.name}</span>
                        </div>
                        <span className="font-bold text-slate-100">{country.count} users</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 bg-slate-950 border border-slate-850 rounded-2xl space-y-4">
                  <span className="text-xs uppercase font-mono text-slate-400 font-bold block">Client OS Distribution:</span>
                  <div className="divide-y divide-slate-850/50 font-mono text-xs">
                    {[
                      { os: 'macOS Mojave/Ventura', percentage: '45%' },
                      { os: 'Windows 11', percentage: '38%' },
                      { os: 'Linux / Ubuntu x86', percentage: '12%' },
                      { os: 'Chrome OS / Android', percentage: '5%' }
                    ].map(platform => (
                      <div key={platform.os} className="py-3 flex justify-between items-center text-slate-300">
                        <span>{platform.os}</span>
                        <span className="font-bold text-emerald-400">{platform.percentage}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
