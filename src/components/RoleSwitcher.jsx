import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const RoleSwitcher = () => {
  const { currentUser, switchRole } = useAuth();

  const roles = ['Admin', 'DevOps', 'Viewer'];

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'DevOps':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Viewer':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm text-gray-600">Role:</span>
      <select
        value={currentUser?.role || 'Viewer'}
        onChange={(e) => switchRole(e.target.value)}
        className={`px-3 py-1 border-2 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 cursor-pointer ${getRoleColor(currentUser?.role)}`}
      >
        {roles.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>
    </div>
  );
};

export default RoleSwitcher;
