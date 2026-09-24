import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types';
import { authApi, ApiError } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('carbontrack_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('carbontrack_token'));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Validate session if token exists
    if (token && !user) {
      authApi
        .getProfile()
        .then((res) => {
          if (res.user) {
            setUser(res.user);
            localStorage.setItem('carbontrack_user', JSON.stringify(res.user));
          }
        })
        .catch(() => {
          logout();
        });
    }
  }, [token, user]);

  const extractAuth = (res: AuthResponse) => ({
    token: (res as unknown as { data?: { token?: string } }).data?.token ?? res.token,
    user: (res as unknown as { data?: { user?: User } }).data?.user ?? res.user,
  });

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.login({ email, password });
      const { token: tok, user: usr } = extractAuth(res);
      if (res.success && tok && usr) {
        setToken(tok);
        setUser(usr);
        localStorage.setItem('carbontrack_token', tok);
        localStorage.setItem('carbontrack_user', JSON.stringify(usr));
      } else {
        throw new Error(res.message || 'Login failed');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Invalid email or password';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.register({ name, email, password });
      const { token: tok, user: usr } = extractAuth(res);
      if (res.success && tok && usr) {
        setToken(tok);
        setUser(usr);
        localStorage.setItem('carbontrack_token', tok);
        localStorage.setItem('carbontrack_user', JSON.stringify(usr));
      } else {
        throw new Error(res.message || 'Registration failed');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Registration failed. Please check inputs.';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('carbontrack_token');
    localStorage.removeItem('carbontrack_user');
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        error,
        login,
        register,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
