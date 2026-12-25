import { useState, useCallback, useMemo } from 'react';
import { AuthContext } from './contexts';
import authService from '../services/authService';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => authService.getCurrentUser());

  const login = useCallback(async (username, password) => {
    const userData = await authService.login(username, password);
    setUser(userData);
    return userData;
  }, []);

  const register = useCallback(async (userData) => {
    return await authService.register(userData);
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback((partial) => {
    const updated = authService.updateStoredUser(partial);
    if (updated) {
      setUser(updated);
    }
  }, []);

  const isAuthenticated = useCallback(() => {
    return !!user && authService.isAuthenticated();
  }, [user]);

  const hasRole = useCallback((role) => {
    return user?.roles?.includes(role) || false;
  }, [user]);

  const isAdmin = useCallback(() => {
    return hasRole('ROLE_ADMIN');
  }, [hasRole]);

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
      refreshUser,
      isAuthenticated,
      hasRole,
      isAdmin,
      loading: false,
    }),
    [user, login, register, logout, refreshUser, isAuthenticated, hasRole, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
