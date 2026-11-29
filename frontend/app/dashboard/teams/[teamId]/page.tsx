'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  addMemberApi,
  assignTaskApi,
  changeRoleApi,
  createTaskApi,
  getTasksApi,
  getTeamApi,
  removeMemberApi,
  Task,
  TeamDetails,
} from '../../api';

const inputClass =
  'px-3 py-2 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm placeholder-slate-600';
const buttonClass =
  'py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-sm disabled:opacity-50 cursor-pointer';
const smallButtonClass =
  'py-1 px-2 text-xs text-slate-400 hover:text-white border border-purple-800 rounded-sm cursor-pointer';
const sectionTitleClass = 'text-xs font-semibold text-slate-400 uppercase tracking-wider';

export default function TeamPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black p-4 text-slate-400">Loading...</main>}>
      <TeamContent />
    </Suspense>
  );
}

function TeamContent() {
  const router = useRouter();
  const params = useParams();
  const rawTeamId = params?.teamId;
  const teamId = Array.isArray(rawTeamId) ? rawTeamId[0] : (rawTeamId ?? '');

  const [team, setTeam] = useState<TeamDetails | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');

  const load = useCallback(async () => {
    if (!teamId || teamId === 'undefined') {
      setError('Missing team id in the URL.');
      setLoading(false);
      return;
    }
    const [teamResult, tasksResult] = await Promise.all([getTeamApi(teamId), getTasksApi(teamId)]);

    if (
      (!teamResult.success && teamResult.unauthorized) ||
      (!tasksResult.success && tasksResult.unauthorized)
    ) {
      router.replace('/');
      return;
    }
    if (!teamResult.success) {
      setError(teamResult.error);
      setLoading(false);
      return;
    }
    if (!tasksResult.success) {
      setError(tasksResult.error);
      setLoading(false);
      return;
    }
    setTeam(teamResult.data);
    setTasks(tasksResult.data);
    setLoading(false);
  }, [teamId, router]);

  useEffect(() => {
    if (!localStorage.getItem('access_token')) {
      router.replace('/');
      return;
    }
    load();
  }, [load, router]);

  // Runs an API action, shows its error (if any) and reloads on success.
  const run = async (action: () => Promise<{ success: boolean; error?: string; unauthorized?: boolean }>) => {
    setError(null);
    const result = await action();
    if (!result.success) {
      if (result.unauthorized) return router.replace('/');
      setError(result.error ?? 'Request failed.');
      return false;
    }
    await load();
    return true;
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await run(() => addMemberApi(teamId, memberEmail.trim(), memberRole))) {
      setMemberEmail('');
      setMemberRole('MEMBER');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await run(() => createTaskApi(teamId, taskTitle.trim(), taskDescription.trim()))) {
      setTaskTitle('');
      setTaskDescription('');
    }
  };

  if (loading) {
    return <main className="min-h-screen bg-black p-4 text-slate-400">Loading...</main>;
  }

  if (!team) {
    return (
      <main className="min-h-screen bg-black p-4 flex flex-col items-center gap-4">
        <p className="text-red-400 font-medium">{error ?? 'Team not found.'}</p>
        <Link href="/dashboard" className="text-purple-400 hover:text-white text-sm">
          ← Back to teams
        </Link>
      </main>
    );
  }

  const isOwner = team.yourRole === 'OWNER';
  const canManage = isOwner || team.yourRole === 'ADMIN';
  const memberEmailById = new Map(team.members.map((m) => [m.userId, m.email]));

  return (
    <main className="min-h-screen bg-black font-monospace p-4">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-8">
        <header className="flex flex-col gap-1 border-b border-purple-800 pb-4">
          <Link href="/dashboard" className="text-purple-400 hover:text-white text-sm">
            ← Back to teams
          </Link>
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white">{team.name}</h1>
            <span className="text-xs text-purple-400 uppercase tracking-wider">
              You: {team.yourRole}
            </span>
          </div>
        </header>

        {error && <p className="text-red-400 text-center font-medium">{error}</p>}

        {/* Members */}
        <section className="flex flex-col gap-3">
          <h2 className={sectionTitleClass}>Members</h2>
          {team.members.map((member) => {
            const canRemove =
              canManage && member.role !== 'OWNER' && (isOwner || member.role === 'MEMBER');
            return (
              <div
                key={member.userId}
                className="flex items-center justify-between gap-2 p-3 border border-purple-800 rounded-sm"
              >
                <span className="text-white text-sm break-all">{member.email}</span>
                <div className="flex items-center gap-2">
                  {isOwner && member.role !== 'OWNER' ? (
                    <select
                      value={member.role}
                      onChange={(e) =>
                        run(() =>
                          changeRoleApi(teamId, member.userId, e.target.value as 'ADMIN' | 'MEMBER'),
                        )
                      }
                      className={inputClass}
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="MEMBER">MEMBER</option>
                    </select>
                  ) : (
                    <span className="text-xs text-purple-400 uppercase tracking-wider">
                      {member.role}
                    </span>
                  )}
                  {canRemove && (
                    <button
                      onClick={() => run(() => removeMemberApi(teamId, member.userId))}
                      className={smallButtonClass}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {canManage && (
            <form onSubmit={handleAddMember} className="flex flex-col gap-4 mt-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider"> Email </label>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm placeholder-slate-600"
                  placeholder="name@example.com"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider"> Role </label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as 'ADMIN' | 'MEMBER')}
                  className="w-full px-4 py-2.5 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm placeholder-slate-600"
                >
                  <option value="MEMBER">MEMBER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>

              <button type="submit" className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-sm shadow-lg shadow-purple-600/20 transition-all disabled:opacity-50 cursor-pointer text-sm">
                Add member
              </button>
            </form>
          )}
        </section>

        {/* Tasks */}
        <section className="flex flex-col gap-3">
          <h2 className={sectionTitleClass}>Tasks</h2>
          {tasks.length === 0 && <p className="text-slate-400 text-sm">No tasks yet.</p>}
          {tasks.map((task) => (
            <div key={task.id} className="flex flex-col gap-2 p-3 border border-purple-800 rounded-sm">
              <span className="text-white font-semibold">{task.title}</span>
              {task.description && <p className="text-slate-400 text-sm">{task.description}</p>}
              <div className="flex items-center gap-2 text-sm">
                <span className="text-xs text-slate-400 uppercase tracking-wider">Assignee</span>
                {canManage ? (
                  <select
                    value={task.assigneeId ?? ''}
                    onChange={(e) =>
                      run(() => assignTaskApi(teamId, task.id, e.target.value || null))
                    }
                    className={inputClass}
                  >
                    <option value="">Unassigned</option>
                    {team.members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.email}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-white">
                    {task.assigneeId ? (memberEmailById.get(task.assigneeId) ?? 'Unknown') : 'Unassigned'}
                  </span>
                )}
              </div>
            </div>
          ))}

          {canManage ? (
            <form onSubmit={handleCreateTask} className="flex flex-col gap-4 mt-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider"> Title </label>
                <input
                  required
                  maxLength={200}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm placeholder-slate-600"
                  placeholder="Task title"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider"> Description </label>
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm placeholder-slate-600"
                  placeholder="Optional"
                />
              </div>

              <button type="submit" className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-sm shadow-lg shadow-purple-600/20 transition-all disabled:opacity-50 cursor-pointer text-sm">
                Add task
              </button>
            </form>
          ) : (
            <p className="text-slate-400 text-xs">Only owners and admins can create or assign tasks.</p>
          )}
        </section>
      </div>
    </main>
  );
}
