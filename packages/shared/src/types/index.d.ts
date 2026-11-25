export type UserRole = 'admin' | 'sales_manager' | 'sales_rep' | 'viewer';
export type RecordScope = 'own' | 'team' | 'all';
export interface UserWorkspaceMembership {
    workspaceId: string;
    role: UserRole;
    teamId?: string;
    scope: RecordScope;
}
export interface IUser {
    id: string;
    name: string;
    email: string;
    photoUrl?: string;
    timezone: string;
    workingHours?: {
        start: string;
        end: string;
    };
    emailSignature?: string;
    twoFactorEnabled: boolean;
    status: 'active' | 'invited' | 'disabled';
    createdAt: string;
    updatedAt: string;
}
export interface IWorkspace {
    id: string;
    name: string;
    industry?: string;
    currency: string;
    timezone: string;
    teamSize?: string;
    planId: 'free' | 'starter' | 'growth' | 'pro';
    status: 'active' | 'suspended' | 'trial';
    createdAt: string;
    updatedAt: string;
}
export type LifecycleStage = 'Lead' | 'Qualified' | 'Customer' | 'Lost / Inactive';
export interface IContact {
    id: string;
    workspaceId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    jobTitle?: string;
    companyId?: string;
    companyName?: string;
    ownerId: string;
    ownerName?: string;
    lifecycleStage: LifecycleStage;
    source: string;
    tags: string[];
    doNotContact: boolean;
    address?: {
        street?: string;
        city?: string;
        state?: string;
        country?: string;
        postalCode?: string;
    };
    custom?: Record<string, any>;
    lastActivityAt?: string;
    createdAt: string;
    updatedAt: string;
}
export interface ICompany {
    id: string;
    workspaceId: string;
    name: string;
    domain?: string;
    industry?: string;
    size?: string;
    phone?: string;
    ownerId: string;
    ownerName?: string;
    annualRevenue?: number;
    city?: string;
    country?: string;
    tags: string[];
    custom?: Record<string, any>;
    contactCount?: number;
    dealCount?: number;
    createdAt: string;
    updatedAt: string;
}
export interface ITeam {
    id: string;
    workspaceId: string;
    name: string;
    managerId?: string;
    memberIds: string[];
    createdAt: string;
    updatedAt: string;
}
export interface AuthSession {
    user: IUser;
    workspace: IWorkspace;
    role: UserRole;
    teamId?: string;
    scope: RecordScope;
    token: string;
    refreshToken: string;
}
