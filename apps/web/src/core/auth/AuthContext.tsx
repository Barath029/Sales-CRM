import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

export interface User {
  id: string;
  name: string;
  email: string;
  timezone: string;
  photoUrl?: string;
}

export interface Workspace {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  planId: string;
  onboarding: {
    firstContactAdded: boolean;
    firstDealCreated: boolean;
    teammateInvited: boolean;
    emailConnected: boolean;
  };
}

interface AuthContextType {
  user: User | null;
  workspace: Workspace | null;
  role: string | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User, workspace: Workspace, role: string) => void;
  logout: () => void;
  updateWorkspaceState: (ws: Partial<Workspace>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('crm_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('crm_token');
      if (savedToken) {
        try {
          const res = await api.get('/workspaces/current');
          setWorkspace(res.data.workspace);
          setRole(res.data.currentRole);

          const meRes = await api.get('/auth/me');
          setUser(meRes.data.user);
        } catch (err: any) {
          console.error('Failed to restore session:', err);
          if (err?.response?.status === 401) {
            logout();
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = (newToken: string, newUser: User, newWorkspace: Workspace, newRole: string) => {
    localStorage.setItem('crm_token', newToken);
    if (newWorkspace?.id) {
      localStorage.setItem('crm_workspace_id', newWorkspace.id);
    }
    setToken(newToken);
    setUser(newUser);
    setWorkspace(newWorkspace);
    setRole(newRole);
  };

  const logout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_workspace_id');
    setToken(null);
    setUser(null);
    setWorkspace(null);
    setRole(null);
  };

  const updateWorkspaceState = (ws: Partial<Workspace>) => {
    setWorkspace(prev => (prev ? { ...prev, ...ws } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        role,
        token,
        loading,
        login,
        logout,
        updateWorkspaceState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
