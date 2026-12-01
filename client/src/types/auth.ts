export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'COUNSELOR';

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
}

export interface AuthUser {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
  workspace: WorkspaceSummary;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  COUNSELOR: 'Counselor',
};
