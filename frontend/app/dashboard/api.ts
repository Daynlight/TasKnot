'use client';

const BACKEND_ADDRESS = process.env.NEXT_PUBLIC_BACKEND_ADDRESS;

export type TeamRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface TeamSummary {
  id: string;
  name: string;
  role: TeamRole;
}

export interface TeamMemberInfo {
  userId: string;
  email: string;
  role: TeamRole;
}

export interface TeamDetails {
  id: string;
  name: string;
  yourRole: TeamRole;
  members: TeamMemberInfo[];
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  teamId: string;
  assigneeId: string | null;
  createdAt: string;
}

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; unauthorized?: boolean };

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const token = localStorage.getItem('access_token');
    const res = await fetch(`${BACKEND_ADDRESS}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });

    if (res.status === 401) {
      localStorage.removeItem('access_token');
      return { success: false, error: 'Session expired. Please log in again.', unauthorized: true };
    }

    if (res.status === 204) {
      return { success: true, data: undefined as T };
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
      return { success: false, error: message || `Request failed (${res.status})` };
    }

    return { success: true, data: data as T };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Failed to connect.' };
  }
}

// ---------- Teams ----------
export const getTeamsApi = () => request<TeamSummary[]>('GET', '/teams');

export const createTeamApi = (name: string) =>
  request<{ id: string; name: string }>('POST', '/teams', { name });

export const getTeamApi = (teamId: string) =>
  request<TeamDetails>('GET', `/teams/${teamId}`);

export const addMemberApi = (teamId: string, email: string, role: 'ADMIN' | 'MEMBER') =>
  request<TeamMemberInfo>('POST', `/teams/${teamId}/members`, { email, role });

export const changeRoleApi = (teamId: string, userId: string, role: 'ADMIN' | 'MEMBER') =>
  request<{ userId: string; role: TeamRole }>('PATCH', `/teams/${teamId}/members/${userId}`, { role });

export const removeMemberApi = (teamId: string, userId: string) =>
  request<void>('DELETE', `/teams/${teamId}/members/${userId}`);

// ---------- Tasks ----------
export const getTasksApi = (teamId: string) =>
  request<Task[]>('GET', `/teams/${teamId}/tasks`);

export const createTaskApi = (teamId: string, title: string, description?: string) =>
  request<Task>('POST', `/teams/${teamId}/tasks`, {
    title,
    ...(description ? { description } : {}),
  });

export const assignTaskApi = (teamId: string, taskId: string, assigneeId: string | null) =>
  request<Task>('PATCH', `/teams/${teamId}/tasks/${taskId}/assignee`, { assigneeId });
