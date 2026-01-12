import React from 'react';
import { useEnvironment } from '../contexts/EnvironmentContext';

const EnvironmentSwitcher = () => {
  const { currentEnvironment, environments, switchEnvironment, getEnvironment } = useEnvironment();
  const currentEnv = getEnvironment();

  const getEnvironmentStyle = (envId) => {
    const env = environments.find(e => e.id === envId);
    const colors = {
      red: 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200',
      yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200',
      blue: 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200'
    };
    return colors[env?.color] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getBadgeStyle = (color) => {
    const colors = {
      red: 'bg-red-500',
      yellow: 'bg-yellow-500',
      blue: 'bg-blue-500'
    };
    return colors[color] || 'bg-gray-500';
  };

  return (
    <div className="relative inline-block">
      <select
        value={currentEnvironment}
        onChange={(e) => switchEnvironment(e.target.value)}
        className={`appearance-none px-4 py-2 pr-10 border-2 rounded-lg font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all cursor-pointer ${getEnvironmentStyle(currentEnvironment)}`}
      >
        {environments.map((env) => (
          <option key={env.id} value={env.id}>
            {env.name}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
      <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${getBadgeStyle(currentEnv?.color)}`}></div>
    </div>
  );
};

export default EnvironmentSwitcher;
