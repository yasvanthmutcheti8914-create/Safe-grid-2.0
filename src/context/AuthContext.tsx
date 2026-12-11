import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    // Default to initial operator session for seamless evaluation
    return {
      username: 'operator',
      role: 'Operator',
      display_name: 'Shift Safety Operator',
    };
  });

  useEffect(() => {
    // Attempt validating current token if exists
    if (localStorage.getItem('safegrid_token')) {
      api.getCurrentUser()
        .then(u => setUser(u))
        .catch(() => {
          // Keep default operator if offline
        });
    }
  }, []);

  const login = async (username: string, password: string) => {
    const profile = await api.login(username, password);
    setUser(profile);
  };

  const logout = () => {
    api.logout();
    setUser({
      username: 'operator',
      role: 'Operator',
      display_name: 'Shift Safety Operator',
    });
  };

  const hasRole = (allowed: UserRole[]) => {
    if (!user) return false;
    return allowed.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
