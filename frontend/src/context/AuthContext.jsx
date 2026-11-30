import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bus_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        const socket = getSocket();
        socket.emit('join:user', res.data.user.id);
        socket.emit('join:role', res.data.user.role);
      })
      .catch(() => {
        localStorage.removeItem('bus_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('bus_token', res.data.token);
    setUser(res.data.user);
    const socket = getSocket();
    socket.emit('join:user', res.data.user.id);
    socket.emit('join:role', res.data.user.role);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('bus_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
