import React, { useState } from 'react';
import type { ReactNode } from 'react';
import type { User, LoginCredentials, SignupCredentials, AuthContextType } from '../types';
import { authService } from '../services/authService';
import { AuthContext } from './useAuth';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // Initialize from localStorage synchronously
    return authService.getStoredUser();
  });
  const [loading] = useState(false);

  const login = async (credentials: LoginCredentials): Promise<void> => {
    // console.log('Login called with credentials:', credentials);
    const loggedInUser = await authService.login(credentials);
    // console.log('Login successful, user:', loggedInUser);
    setUser(loggedInUser);
  };

  const signup = async (credentials: SignupCredentials): Promise<void> => {
    // console.log('Signup called with credentials:', credentials);
    const newUser = await authService.signup(credentials);
    // console.log('Signup successful, new user:', newUser);
    setUser(newUser);

  };

  const logout = (): void => {
    authService.logout();
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
