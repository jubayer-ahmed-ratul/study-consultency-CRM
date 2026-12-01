import { UserRole } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  workspaceId: string;
  role: UserRole;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
