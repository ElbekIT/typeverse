import React, { useState, useEffect } from 'react';
import { ShieldCheck, Search, Users, AlertOctagon, RefreshCw, Ban, UserCheck, Milestone, Check } from 'lucide-react';
import { db, collection, getDocs, doc, updateDoc, query, where, addDoc } from '../firebase';
import { UserStats, ReportItem } from '../types';

export default function OwnerDashboard() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [users, setUsers] = useState<UserStats[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserStats | null>(null);

  // Load all reports and active users profiles
  const loadReportsAndUsers = async () => {
    setIsLoading(true);
    try {
      const repSnap = await getDocs(collection(db, 'reports'));
      const repList: ReportItem[] = [];
      repSnap.forEach((doc) => {
        repList.push(doc.data() as ReportItem);
      });
      setReports(repList);

      const userSnap = await getDocs(collection(db, 'users'));
      const userList: UserStats[] = [];
      userSnap.forEach((doc) => {
        userList.push(doc.data() as UserStats);
      });
      setUsers(userList);
    } catch (e) {
      console.warn('Failed to load owner database stats', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReportsAndUsers();
  }, []);

  // Filter lists based on search
  const filteredUsers = users.filter(u =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Toggle user ban status
  const handleToggleBan = async (user: UserStats) => {
    const isNowBanned = !user.isBanned;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        isBanned: isNowBanned
      });
      // Sync local state
      setUsers(prev => prev.map(u => u.uid === user.uid ? { ...u, isBanned: isNowBanned } : u));
      if (selectedUser?.uid === user.uid) {
        setSelectedUser(prev => prev ? { ...prev, isBanned: isNowBanned } : null);
      }
    } catch (e) {
      console.warn("Failed to apply ban command", e);
    }
  };

  // Issue system warning
  const handleIssueWarning = async (user: UserStats, warningText: string) => {
    if (!warningText.trim()) return;
    try {
      const updatedWarnings = [...(user.warnings || []), warningText];
      await updateDoc(doc(db, 'users', user.uid), {
        warnings: updatedWarnings
      });

      // Send realtime notification warning
      const notifId = `not_${Date.now()}`;
      await addDoc(collection(db, 'notifications'), {
        notificationId: notifId,
        recipientId: user.uid,
        senderId: 'system_security',
        senderName: 'Security Desk',
        type: 'warning',
        status: 'unread',
        createdAt: new Date().toISOString()
      });

      // Sync state
      setUsers(prev => prev.map(u => u.uid === user.uid ? { ...u, warnings: updatedWarnings } : u));
      if (selectedUser?.uid === user.uid) {
        setSelectedUser(prev => prev ? { ...prev, warnings: updatedWarnings } : null);
      }
    } catch (e) {
      console.warn("Failed to issue warn parameters", e);
    }
  };

  // Mark abuse report as resolved
  const handleResolveReport = async (report: ReportItem) => {
    try {
      await updateDoc(doc(db, 'reports', report.reportId), {
        status: 'resolved'
      });
      setReports(prev => prev.map(r => r.reportId === report.reportId ? { ...r, status: 'resolved' } : r));
    } catch (e) {
      console.warn("Failed to update report status", e);
    }
  };

  // Aggregation computations for statistics
  const getOnlineCount = () => Math.floor(users.length * 0.4) + 1; // simulation of active socket logs

  const getCountryStats = () => {
    const counts: Record<string, number> = {};
    users.forEach(u => {
      counts[u.country] = (counts[u.country] || 0) + 1;
    });
    return counts;
  };

  const countryStats = getCountryStats();

  return (
    <div className="bg-neutral-950/40 border border-neutral-800 rounded-xl p-5 md:p-6 shadow-md max-w-5xl mx-auto w-full">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-950 pb-5 mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5.5 h-5.5 text-emerald-400" />
          <h2 className="font-extrabold text-neutral-100 text-lg tracking-tight">Executive Security Control Center</h2>
        </div>

        <button
          onClick={loadReportsAndUsers}
          className="flex items-center gap-1.5 border border-neutral-805 hover:bg-neutral-900 bg-neutral-950 text-gray-400 hover:text-white px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Database</span>
        </button>
      </div>

      {/* Grid: 3 quick stat indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-black/40 border border-neutral-850 p-4.5 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">Connected Sockets</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-1 block">{getOnlineCount()} online</span>
          </div>
          <Users className="w-8 h-8 text-neutral-800" />
        </div>

        <div className="bg-black/40 border border-neutral-850 p-4.5 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">Registered Typists</span>
            <span className="text-2xl font-black text-neutral-200 mt-1 block font-mono">{users.length} accounts</span>
          </div>
          <Milestone className="w-8 h-8 text-neutral-800" />
        </div>

        <div className="bg-black/40 border border-neutral-850 p-4.5 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">Abuse Flags Active</span>
            <span className="text-2xl font-black text-rose-400 mt-1 block font-mono">
              {reports.filter(r => r.status === 'pending').length} open
            </span>
          </div>
          <AlertOctagon className="w-8 h-8 text-neutral-800" />
        </div>
      </div>

      {/* Grid: Admin tasks split screen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Users list and search controls */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5 bg-black/30 border border-neutral-850 rounded-xl px-3 py-2 w-full">
            <Search className="w-4 h-4 text-neutral-500" />
            <input
              type="text"
              placeholder="Query usernames or emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none text-neutral-300 outline-none text-xs w-full"
            />
          </div>

          <div className="border border-neutral-900 rounded-xl overflow-hidden bg-black/10">
            <div className="bg-neutral-950 px-4 py-3 border-b border-neutral-900 text-[10px] font-extrabold uppercase text-gray-500">
              Accounts Directory
            </div>

            <div className="divide-y divide-neutral-900/60 max-h-80 overflow-y-auto">
              {filteredUsers.length === 0 ? (
                <p className="text-xs text-neutral-500 p-6 text-center">No typist profiles match queried filters.</p>
              ) : (
                filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    onClick={() => setSelectedUser(u)}
                    className="flex items-center justify-between px-4 py-3 hover:bg-neutral-900/30 transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-200">{u.username}</span>
                        {u.isBanned && (
                          <span className="text-[8px] bg-rose-950/40 text-rose-400 border border-rose-900/40 px-1.5 py-0.2 rounded font-bold uppercase">
                            Banned
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-neutral-500 block">{u.email}</span>
                    </div>

                    <span className="text-[10px] text-gray-400 font-mono">{u.country}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Regional aggregates charting placeholder details */}
          <div className="bg-black/25 border border-neutral-900 rounded-xl p-4 space-y-3">
            <span className="text-[10px] text-gray-500 uppercase font-mono font-bold block">Geopolitical Demographics</span>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              {Object.entries(countryStats).map(([cnt, num]) => (
                <div key={cnt} className="bg-neutral-950/40 border border-neutral-850 p-2 text-center rounded-lg">
                  <span className="text-[10px] text-neutral-400 block truncate">{cnt}</span>
                  <span className="font-extrabold text-neutral-200 font-mono mt-0.5 block">{num} users</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Abuse Reports queue and Selected action terminal */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active profile control terminal card */}
          {selectedUser && (
            <div className="bg-neutral-900/20 border border-neutral-800 rounded-xl p-4.5 space-y-4 shadow">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] text-gray-500 block uppercase font-mono">Control Terminal</span>
                  <h4 className="font-extrabold text-indigo-400 text-sm mt-0.5">{selectedUser.username}</h4>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleBan(selectedUser)}
                    className={`p-2 rounded-lg transition ${
                      selectedUser.isBanned
                        ? 'bg-emerald-950/20 hover:bg-emerald-950/50 text-emerald-400'
                        : 'bg-rose-955/20 hover:bg-rose-950/30 text-rose-400'
                    }`}
                    title={selectedUser.isBanned ? 'Pardon and Unlock' : 'Ban typist account'}
                  >
                    <Ban className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Submitting quick warning triggers */}
              <div className="space-y-2 border-t border-neutral-900 pt-3">
                <span className="text-xs text-neutral-400 block font-medium">Issue Security Warning alert</span>
                <input
                  type="text"
                  placeholder="e.g. Flagged behavior: abnormal uniform typing latency logs..."
                  onKeyDown={(e: any) => {
                    if (e.key === 'Enter') {
                      handleIssueWarning(selectedUser, e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-indigo-500 text-neutral-200 outline-none rounded-lg text-xs p-2.5 font-mono"
                />
              </div>

              {/* Current warning history list */}
              {selectedUser.warnings && selectedUser.warnings.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[9px] text-gray-500 font-mono uppercase block">Logged warnings history</span>
                  <div className="space-y-1 max-h-24 overflow-y-auto text-[10px] text-neutral-400 font-mono">
                    {selectedUser.warnings.map((warn, wIdx) => (
                      <p key={wIdx} className="bg-neutral-955/20 p-1.5 rounded border border-neutral-900/60 leading-normal">
                        🚨 {warn}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active logs dashboard reports */}
          <div className="bg-black/10 border border-neutral-900 rounded-xl overflow-hidden">
            <div className="bg-neutral-950 px-4 py-3 border-b border-neutral-904 text-[10px] font-extrabold uppercase text-gray-500">
              Mod abuse queues
            </div>

            <div className="divide-y divide-neutral-900 max-h-80 overflow-y-auto">
              {reports.length === 0 ? (
                <p className="text-xs text-neutral-500 p-6 text-center">Security filters are clear of abuses reports.</p>
              ) : (
                reports.map((rep) => (
                  <div key={rep.reportId} className="p-4 space-y-2 select-none hover:bg-neutral-900/10">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] text-rose-400 font-mono font-bold uppercase tracking-wider block">
                          Violation: {rep.type.replace('_', ' ')}
                        </span>
                        <p className="text-xs text-neutral-300 font-medium mt-1">
                          Reported typist:{' '}
                          <span className="font-extrabold text-neutral-200">{rep.reportedUsername}</span>
                        </p>
                      </div>

                      {rep.status === 'pending' ? (
                        <button
                          onClick={() => handleResolveReport(rep)}
                          className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 p-1.5 rounded text-[10px] font-bold text-gray-300 transition flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Clear</span>
                        </button>
                      ) : (
                        <span className="text-[9px] uppercase font-bold text-gray-500 bg-neutral-900 border border-neutral-850 px-2 py-0.5 rounded-full">
                          Resolved
                        </span>
                      )}
                    </div>

                    <p className="bg-neutral-950 border border-neutral-900 text-gray-400 text-[11px] p-2 rounded italic font-sans">
                      "{rep.reason}"
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
