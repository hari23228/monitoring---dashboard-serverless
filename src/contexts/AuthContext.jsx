import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate auth check - in production, check JWT/session
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    } else {
      // Default to Admin role for demo
      const defaultUser = {
        id: '1',
        name: 'John Doe',
        email: 'admin@company.com',
        role: 'Admin', // Admin, DevOps, Viewer
      };
      setCurrentUser(defaultUser);
      localStorage.setItem('currentUser', JSON.stringify(defaultUser));
    }
    setIsLoading(false);
  }, []);

  const switchRole = (role) => {
    const updatedUser = { ...currentUser, role };
    setCurrentUser(updatedUser);
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
  };

  const hasPermission = (permission) => {
    if (!currentUser) return false;

    const permissions = {
      Admin: ['read', 'write', 'configure', 'manage_incidents', 'view_config'],
      DevOps: ['read', 'write', 'manage_incidents'],
      Viewer: ['read'],
    };

    return permissions[currentUser.role]?.includes(permission) || false;
  };

  const value = {
    currentUser,
    isLoading,
    switchRole,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
