import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState(() => localStorage.getItem('profileId'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const stored = localStorage.getItem('user');
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
        const profs = localStorage.getItem('profiles');
        if (profs) setProfiles(JSON.parse(profs));
      } catch (e) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('profiles');
      }
    }
    setLoading(false);
  }, []);

  const login = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    localStorage.setItem('profiles', JSON.stringify(data.profiles || []));
    setUser(data.user);
    setProfiles(data.profiles || []);
    if (data.profiles?.length === 1) {
      setProfileId(String(data.profiles[0].id));
      localStorage.setItem('profileId', data.profiles[0].id);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('profiles');
    localStorage.removeItem('profileId');
    setUser(null);
    setProfiles([]);
    setProfileId(null);
  };

  const selectProfile = (id) => {
    setProfileId(String(id));
    localStorage.setItem('profileId', id);
  };

  const isLoggedIn = !!user && !!localStorage.getItem('token');

  return (
    <AuthContext.Provider
      value={{
        user,
        profiles,
        profileId,
        login,
        logout,
        selectProfile,
        setProfiles,
        isLoggedIn,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
