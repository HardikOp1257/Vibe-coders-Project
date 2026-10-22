import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types';
import { authApi, demoApi, ApiError } from '../services/api';

const DEMO_EMAIL = 'demo@carbontrack.app';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isDemoUser: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  clearError: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('carbontrack_user');
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return JSON.parse(saved);
    } catch {
      try { localStorage.removeItem('carbontrack_user'); } catch {}
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem('carbontrack_token');
      if (!saved || saved === 'undefined' || saved === 'null') return null;
      return saved;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // On load, if a token exists but no cached user, restore the profile from the
  // backend. There is no silent auto-login to the demo account: a visitor must
  // explicitly choose "Try Demo" or sign in.
  useEffect(() => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('carbontrack_auth_expired', handleAuthExpired);
    return () => window.removeEventListener('carbontrack_auth_expired', handleAuthExpired);
  }, []);

  const extractAuth = (res: AuthResponse) => ({
    token: (res as unknown as { data?: { token?: string } }).data?.token ?? res.token,
    user: (res as unknown as { data?: { user?: User } }).data?.user ?? res.user,
  });

  const persistSession = (tok: string, usr: User) => {
    setToken(tok);
    setUser(usr);
    localStorage.setItem('carbontrack_token', tok);
    localStorage.setItem('carbontrack_user', JSON.stringify(usr));
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.login({ email, password });
      const { token: tok, user: usr } = extractAuth(res);
      if (res.success && tok && usr) {
        persistSession(tok, usr);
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
        persistSession(tok, usr);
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

  // Explicit demo login: provisions the dedicated demo account (idempotent) and
  // switches the current session to it. Real users are never switched silently.
  const demoLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await demoApi.login();
      const { token: tok, user: usr } = extractAuth(res);
      if (res.success && tok && usr) {
        persistSession(tok, usr);
      } else {
        throw new Error('Demo login failed. Is the backend running?');
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to open the demo account. Please check the backend connection.';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('carbontrack_token');
    localStorage.removeItem('carbontrack_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (nextUser: User) => {
    setUser(nextUser);
    try {
      localStorage.setItem('carbontrack_user', JSON.stringify(nextUser));
    } catch {
      // ignore storage errors
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isDemoUser: !!user && user.email.toLowerCase() === DEMO_EMAIL,
        isLoading,
        error,
        login,
        register,
        demoLogin,
        logout,
        clearError,
        updateUser,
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
