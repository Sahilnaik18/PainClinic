import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, authTokenStorage } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const { data } = await authApi.me();
        setUser(data.user);
      } catch (error) {
        authTokenStorage.clear();
        setUser(null);
      } finally {
        setBootstrapping(false);
      }
    };

    restoreSession();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      bootstrapping,
      login: (payload) => {
        if (payload.token) {
          authTokenStorage.set(payload.token);
        }
        setUser(payload.user);
      },
      logout: async () => {
        try {
          await authApi.logout();
        } catch (error) {
          // Ignore logout transport errors and clear local auth state anyway.
        }
        authTokenStorage.clear();
        setUser(null);
      },
    }),
    [user, bootstrapping]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
