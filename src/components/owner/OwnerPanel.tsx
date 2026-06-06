/**
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserProfile, UserReport, AntiCheatLog, ModeratorWarning, ModeratorBan, Tournament } from '../../types';
import { Shield, Search, Ban, AlertOctagon, Volume2, Calendar, Database, Radio, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';

interface OwnerPanelProps {
  users: UserProfile[];
  reports: UserReport[];
  cheatLogs: AntiCheatLog[];
  warnings: ModeratorWarning[];
  bans: ModeratorBan[];
  tournaments: Tournament[];
  maintenanceMode: boolean;
  onToggleMaintenance: () => void;
  onWarnUser: (uid: string, reason: string) => Promise<void>;
  onBanUser: (uid: string, reason: string, durationDays: number) => Promise<void>;
  onUnbanUser: (uid: string) => Promise<void>;
  onResolveReport: (reportId: string) => Promise<void>;
  onCreateTournament: (title: string, type: 'daily' | 'weekly' | 'monthly', text: string) => Promise<void>;
  onSendAnnouncement: (message: string) => Promise<void>;
}

export const OwnerPanel: React.FC<OwnerPanelProps> = ({
  users,
  reports,
  cheatLogs,
  warnings,
  bans,
  tournaments,
  maintenanceMode,
  onToggleMaintenance,
  onWarnUser,
  onBanUser,
  onUnbanUser,
  onResolveReport,
  onCreateTournament,
  onSendAnnouncement
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'reports' | 'cheat' | 'tournaments' | 'broadcast'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals / forms state
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [warnReason, setWarnReason] = useState('');
  const [banReason, setBanReason] = useState('');
  const [banDuration, setBanDuration] = useState(7);
  
  const [tourTitle, setTourTitle] = useState('');
  const [tourType, setTourType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [tourText, setTourText] = useState('');
  
  const [announcementMsg, setAnnouncementMsg] = useState('');

  // 1. Filtered users lookup
  const filteredUsers = users.filter((u) => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleWarnAction = async () => {
    if (!selectedUser || !warnReason.trim()) return;
    await onWarnUser(selectedUser.uid, warnReason);
    setWarnReason('');
    setSelectedUser(null);
    alert(`Warned user: @${selectedUser.username}`);
  };

  const handleBanAction = async () => {
    if (!selectedUser || !banReason.trim()) return;
    await onBanUser(selectedUser.uid, banReason, banDuration);
    setBanReason('');
    setSelectedUser(null);
    alert(`Banned user: @${selectedUser.username} for ${banDuration} days`);
  };

  const handleCreateTourSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tourTitle.trim() || !tourText.trim()) return;
    await onCreateTournament(tourTitle.trim(), tourType, tourText.trim());
    setTourTitle('');
    setTourText('');
    alert(`Dispatched tournament event: "${tourTitle}"`);
  };

  const handleAnnounceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementMsg.trim()) return;
    await onSendAnnouncement(announcementMsg.trim());
    setAnnouncementMsg('');
    alert(`Global alert broadcasted!`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-left" id="owner-panel-container">
      {/* Top Banner Control Rail */}
      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row gap-6 items-center justify-between shadow-2xl">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center">
            <Shield className="w-6 h-6 text-indigo-400" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              Owner Panel Command System
              <span className="bg-indigo-600/20 border border-indigo-500 text-indigo-300 font-mono text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">ROLE_OWNER</span>
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">Verified telemetry controls, anti-cheat logs, and tournament builders.</p>
          </div>
        </div>

        {/* Maintenance toggle */}
        <div className="flex items-center gap-3 bg-slate-950 px-4 py-2.5 rounded-2xl border border-slate-800">
          <span className="text-xs font-semibold text-slate-300">Platform Maintenance Mode</span>
          <button onClick={onToggleMaintenance} className="focus:outline-none transition-transform hover:scale-105 active:scale-95">
            {maintenanceMode ? (
              <ToggleRight className="w-8 h-8 text-indigo-400" />
            ) : (
              <ToggleLeft className="w-8 h-8 text-slate-600" />
            )}
          </button>
        </div>
      </section>

      {/* Primary tabs */}
      <div className="flex border-b border-slate-800 gap-1 overflow-x-auto">
        {[
          { id: 'users', label: 'Registered Users', count: users.length },
          { id: 'reports', label: 'User Reports', count: reports.length },
          { id: 'cheat', label: 'Anti Cheat Heuristics', count: cheatLogs.length },
          { id: 'tournaments', label: 'Tournaments Planner', count: tournaments.length },
          { id: 'broadcast', label: 'Global Alerts' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`py-2 px-4 text-xs font-bold whitespace-nowrap tracking-wider uppercase border-b-2 transition-all ${
              activeTab === tab.id
                ? 'border-indigo-500 text-indigo-300 bg-slate-900/40 rounded-t-xl'
                : 'border-transparent text-slate-400 hover:text-slate-300'
            }`}
          >
            {tab.label} {tab.count !== undefined && <span className="ml-1 text-[10px] font-mono opacity-50">({tab.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab body content */}
      <div className="p-1">
        {/* USERS REGISTRY */}
        {activeTab === 'users' && (
          <div id="owner-users" className="space-y-4">
            <div className="flex items-center gap-3 bg-slate-950 border border-slate-850 p-3 rounded-2xl">
              <Search className="w-5 h-5 text-slate-550 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search usernames or emails..."
                className="w-full bg-transparent border-none text-slate-200 text-xs focus:outline-none font-mono"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((user) => {
                const isBanned = user.status === 'banned';
                const isWarned = user.status === 'warned';
                return (
                  <div
                    key={user.uid}
                    className="bg-slate-900/35 border border-slate-800 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="flex justify-between items-start">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-200 block truncate">{user.username}</span>
                        <span className="text-[10px] text-slate-500 font-mono truncate block">{user.email}</span>
                      </div>
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                        isBanned ? 'bg-red-950 text-red-400' : isWarned ? 'bg-yellow-950 text-yellow-400' : 'bg-emerald-950 text-emerald-400'
                      }`}>
                        {user.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-slate-400 border-t border-b border-slate-850 py-2">
                      <div>
                        <span className="block text-slate-550">BEST WPM</span>
                        <span className="font-bold text-slate-300">{user.bestWpm.toFixed(1)}</span>
                      </div>
                      <div>
                        <span className="block text-slate-550">LEVEL</span>
                        <span className="font-bold text-slate-300">{user.level}</span>
                      </div>
                      <div>
                        <span className="block text-slate-550">WORDS</span>
                        <span className="font-bold text-slate-300">{user.totalWords}</span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedUser(user)}
                        className="flex-1 bg-slate-950 border border-slate-800 hover:border-indigo-500 hover:text-indigo-300 text-slate-300 text-[10px] font-bold py-1.5 rounded-lg transition"
                      >
                        MODERATE
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Moderation dialog box overlay */}
            {selectedUser && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <AlertOctagon className="w-5 h-5 text-indigo-400" />
                      Moderate @{selectedUser.username}
                    </h3>
                    <button onClick={() => setSelectedUser(null)} className="text-slate-400 text-xs font-bold hover:text-slate-200">CLOSE</button>
                  </div>

                  {/* Warning module */}
                  <div className="space-y-3 p-3 bg-slate-950 rounded-xl border border-slate-850">
                    <h4 className="text-xs font-bold text-yellow-400">Issue Account Warning</h4>
                    <input
                      type="text"
                      placeholder="Specify warning description"
                      value={warnReason}
                      onChange={(e) => setWarnReason(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono"
                    />
                    <button
                      onClick={handleWarnAction}
                      disabled={!warnReason.trim()}
                      className="w-full bg-yellow-600 hover:bg-yellow-700 disabled:opacity-40 text-black font-bold text-[10px] py-1.5 rounded-lg transition"
                    >
                      LOG WARNING
                    </button>
                  </div>

                  {/* Ban module */}
                  <div className="space-y-3 p-3 bg-slate-950 rounded-xl border border-slate-850">
                    <h4 className="text-xs font-bold text-red-500">Ban Account Protection</h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Reason for ban"
                        value={banReason}
                        onChange={(e) => setBanReason(e.target.value)}
                        className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono"
                      />
                      <select
                        value={banDuration}
                        onChange={(e) => setBanDuration(Number(e.target.value))}
                        className="bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 font-mono p-1"
                      >
                        <option value={1}>1 Day</option>
                        <option value={7}>7 Days</option>
                        <option value={30}>30 Days</option>
                        <option value={365}>Lifetime</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleBanAction}
                        disabled={!banReason.trim()}
                        className="flex-1 bg-red-650 hover:bg-red-750 disabled:opacity-40 text-white font-bold text-[10px] py-1.5 rounded-lg transition"
                      >
                        LOCK ACCOUNT
                      </button>
                      {selectedUser.status === 'banned' && (
                        <button
                          onClick={async () => {
                            await onUnbanUser(selectedUser.uid);
                            setSelectedUser(null);
                          }}
                          className="flex-1 bg-indigo-650 hover:bg-indigo-750 text-white font-bold text-[10px] py-1.5 rounded-lg transition"
                        >
                          UNBAN
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* REPORTS OVERVIEW */}
        {activeTab === 'reports' && (
          <div id="owner-reports" className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-200">Moderator Action Queue</h3>
            {reports.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic block py-12 text-center border border-dashed border-slate-850 rounded-2xl bg-slate-950/20">
                No active user flag reports logged. Beautiful!
              </span>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div key={rep.id} className="bg-slate-900/40 border border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-red-400 uppercase tracking-widest px-2 py-0.5 bg-red-950/25 rounded border border-red-900/50">
                          {rep.reason}
                        </span>
                        <span className="text-slate-505 text-[10px] font-mono">Reported by @{rep.reporterUsername}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-200">Target User: @<span className="text-white font-bold">{rep.reportedUsername}</span></p>
                      <p className="text-[11px] text-slate-400">{rep.details}</p>
                    </div>

                    <button
                      onClick={() => onResolveReport(rep.id)}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition"
                    >
                      RESOLVE REPORT
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* HEURISTIC ANTI CHEAT AUDITS */}
        {activeTab === 'cheat' && (
          <div id="owner-cheat" className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-200">Mechanical Keystroke Anomaly Engine logs</h3>
            {cheatLogs.length === 0 ? (
              <span className="text-[11px] text-slate-500 italic block py-12 text-center border border-dashed border-slate-850 rounded-2xl bg-slate-950/20">
                No automation software signatures flagged today. All speed outputs looks natural.
              </span>
            ) : (
              <div className="space-y-3">
                {cheatLogs.map((log) => (
                  <div key={log.id} className="bg-slate-950 border border-red-900/20 p-4 rounded-2xl space-y-2">
                    <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                      <span className="text-xs font-bold text-red-500 flex items-center gap-1.5">
                        <Ban className="w-4 h-4" />
                        MACRO SIGNATURE TRIGGERED
                      </span>
                      <span className="text-[10px] text-slate-550 font-mono">{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-[10px] text-slate-400">
                      <div>
                        <span>USER TARGET</span>
                        <span className="block text-white font-bold">@{log.username}</span>
                      </div>
                      <div>
                        <span>WPM OUTPUT</span>
                        <span className="block text-red-400 font-bold">{log.wpm} WPM</span>
                      </div>
                      <div>
                        <span>ACCURACY</span>
                        <span className="block text-slate-300">{log.accuracy}%</span>
                      </div>
                      <div>
                        <span>AUTO DEFENSE ACTION</span>
                        <span className="block text-yellow-400">{log.actionTaken.toUpperCase()} LOCK</span>
                      </div>
                    </div>
                    <div className="bg-slate-900 border border-slate-850 p-2.5 rounded-lg">
                      <code className="text-[10px] text-slate-305 block whitespace-pre-wrap">{log.logs}</code>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TOURNAMENTS BUILDER */}
        {activeTab === 'tournaments' && (
          <div id="owner-tour" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Planner Form */}
            <form onSubmit={handleCreateTourSubmit} className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-850 pb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                Schedule Arena Tournament Event
              </h3>

              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block block uppercase font-bold text-[9px] tracking-widest pl-1">Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tashkent Summer Speed Cup"
                  value={tourTitle}
                  onChange={(e) => setTourTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400 block block uppercase font-bold text-[9px] tracking-widest pl-1">Type Bracket</label>
                  <select
                    value={tourType}
                    onChange={(e) => setTourType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none"
                  >
                    <option value="daily">Daily Ladder</option>
                    <option value="weekly">Weekly Cup</option>
                    <option value="monthly">Monthly Grand Slam</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400 block block uppercase font-bold text-[9px] tracking-widest pl-1">Trophy Standard</label>
                  <span className="w-full bg-slate-950/50 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-500 font-mono block">Gold Banner Badge</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 block block uppercase font-bold text-[9px] tracking-widest pl-1">Speed Text Paragraph</label>
                <textarea
                  required
                  placeholder="Provide paragraph for all contenders..."
                  rows={4}
                  value={tourText}
                  onChange={(e) => setTourText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-650 hover:bg-indigo-750 text-white text-xs font-bold py-2 rounded-xl transition"
              >
                PUBLISH ALL-TIME TOURNAMENT BRACKET
              </button>
            </form>

            {/* Existing Brackets */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-200">Current active Tournaments</h3>
              {tournaments.length === 0 ? (
                <span className="text-[10px] text-slate-500 italic block text-center py-12 border border-dashed border-slate-850 rounded-2xl">
                  No active tournament ladders scheduled for this bracket interval.
                </span>
              ) : (
                <div className="space-y-3">
                  {tournaments.map((tour) => (
                    <div key={tour.id} className="bg-slate-950/40 border border-slate-850 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center border-b border-slate-900 pb-1.5">
                        <span className="text-xs font-bold text-slate-200">{tour.title}</span>
                        <span className="bg-indigo-950/50 border border-indigo-900/60 text-indigo-400 font-semibold px-2 py-0.5 rounded text-[9px] uppercase font-mono">
                          {tour.type}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 italic line-clamp-2">"{tour.textToType}"</p>
                      <div className="flex justify-between text-[10px] text-slate-505 font-mono pt-1">
                        <span>Participants: {tour.leaderboard?.length || 0}</span>
                        <span>Starts: {new Date(tour.startTime).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS BROADCAST */}
        {activeTab === 'broadcast' && (
          <div id="owner-broadcast" className="max-w-xl mx-auto bg-slate-900/40 border border-slate-850 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 border-b border-indigo-950 pb-2 flex items-center gap-2">
              <Radio className="w-5 h-5 text-indigo-400" />
              Global Notification Alert
            </h3>
            <p className="text-xs text-slate-404 leading-relaxed">
              Dispatches a synchronized real-time system banner notice directly to all active connected user clients. Perfect for maintenance heads-ups and tournament launches!
            </p>

            <form onSubmit={handleAnnounceSubmit} className="space-y-3">
              <textarea
                required
                placeholder="Declare platform announcement text..."
                rows={3}
                value={announcementMsg}
                onChange={(e) => setAnnouncementMsg(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-xl transition"
              >
                BROADCAST Real-time ALLERT
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
