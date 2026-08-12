import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../utils/api';

const AuthContext = createContext(null);

// Log out after 30 minutes of no mouse/keyboard activity
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
const LAST_ACTIVITY_KEY = 'lastActivity';

function getLastActivity() {
  return Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
}

function touchActivity() {
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

function isSessionExpiredByInactivity() {
  const last = getLastActivity();
  return last > 0 && Date.now() - last > INACTIVITY_TIMEOUT_MS;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const logoutRef = useRef(() => {});

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    setUser(null);
  }, []);

  logoutRef.current = logout;

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    touchActivity();
    setUser(userData);
  };

  // Validate token on load; reject if inactive too long
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    if (isSessionExpiredByInactivity()) {
      localStorage.removeItem('token');
      localStorage.removeItem(LAST_ACTIVITY_KEY);
      setLoading(false);
      return;
    }

    apiRequest('/auth/me')
      .then((data) => {
        touchActivity();
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem(LAST_ACTIVITY_KEY);
      })
      .finally(() => setLoading(false));
  }, []);

  // Track activity and auto-logout when idle
  useEffect(() => {
    if (!user) return;

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    const onActivity = () => touchActivity();

    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const interval = setInterval(() => {
      if (isSessionExpiredByInactivity()) {
        logoutRef.current();
      }
    }, 60_000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(interval);
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
