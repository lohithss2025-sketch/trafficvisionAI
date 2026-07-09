import { useAuthContext } from '../context/AuthContext';

// Custom hook for authentication
export const useAuth = () => {
  const {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
    updateUser,
    hasRole,
    hasAnyRole,
  } = useAuthContext();

  return {
    user,
    loading,
    isAuthenticated,
    login,
    logout,
    updateUser,
    hasRole,
    hasAnyRole,
  };
};

export default useAuth;
