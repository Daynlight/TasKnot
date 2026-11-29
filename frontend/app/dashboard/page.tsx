'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createTeamApi, getTeamsApi, TeamSummary } from './api';

export default function DashboardPage() {
  const router = useRouter();
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTeams = useCallback(async () => {
    const result = await getTeamsApi();
    if (!result.success) {
      if (result.unauthorized) {
        router.replace('/');
        return;
      }
      setError(result.error);
    } else {
      setTeams(result.data);
      setError(null);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    if (!localStorage.getItem('access_token')) {
      router.replace('/');
      return;
    }
    loadTeams();
  }, [loadTeams, router]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    const result = await createTeamApi(name.trim());
    setCreating(false);
    if (!result.success) {
      if (result.unauthorized) return router.replace('/');
      setError(result.error);
      return;
    }
    setName('');
    loadTeams();
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    router.push('/');
  };

  return (
    <main className="min-h-screen bg-black font-monospace p-4">
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-6">
        <header className="flex items-center justify-between border-b border-purple-800 pb-4">
          <h1 className="text-2xl font-bold text-white">TasKnot</h1>
          <button
            onClick={handleLogout}
            className="py-2 px-4 text-sm font-semibold text-slate-400 hover:text-white border border-purple-800 rounded-sm cursor-pointer"
          >
            LOGOUT
          </button>
        </header>

        <form onSubmit={handleCreate} className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            placeholder="New team name"
            className="flex-1 px-4 py-2.5 rounded-sm border border-purple-950 bg-slate-950 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm placeholder-slate-600"
          />
          <button
            type="submit"
            disabled={creating}
            className="py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-sm disabled:opacity-50 cursor-pointer"
          >
            {creating ? '...' : 'Create team'}
          </button>
        </form>

        {error && <p className="text-red-400 text-center font-medium">{error}</p>}

        <section className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Your teams</h2>
          {loading && <p className="text-slate-400 text-sm">Loading...</p>}
          {!loading && teams.length === 0 && (
            <p className="text-slate-400 text-sm">You are not in any team yet. Create one above.</p>
          )}
          {teams.map((team) => (
            <Link
              key={team.id}
              href={`/dashboard/teams/${team.id}`}
              className="flex items-center justify-between p-4 border border-purple-800 rounded-sm hover:bg-purple-950 transition-all"
            >
              <span className="text-white font-semibold">{team.name}</span>
              <span className="text-xs text-purple-400 uppercase tracking-wider">{team.role}</span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
