export interface AuthMembership {
  workspaceId: string;
  role: 'admin' | 'sales_manager' | 'sales_rep' | 'viewer';
  teamId?: string;
  scope: 'own' | 'team' | 'all';
}

export interface AuthUser {
  id: string;
  _id: string;
  name: string;
  email: string;
  timezone: string;
  photoUrl?: string;
  emailSignature?: string;
  status: 'active' | 'invited' | 'disabled';
  memberships: AuthMembership[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      workspaceId?: string;
      membership?: AuthMembership;
    }
  }
}
