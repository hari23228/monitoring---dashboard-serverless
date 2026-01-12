import React, { createContext, useContext, useState } from 'react';

const EnvironmentContext = createContext();

export const useEnvironment = () => {
  const context = useContext(EnvironmentContext);
  if (!context) {
    throw new Error('useEnvironment must be used within EnvironmentProvider');
  }
  return context;
};

export const EnvironmentProvider = ({ children }) => {
  const [currentEnvironment, setCurrentEnvironment] = useState('production');

  const environments = [
    { id: 'production', name: 'Production', color: 'red' },
    { id: 'staging', name: 'Staging', color: 'yellow' },
    { id: 'development', name: 'Development', color: 'blue' },
  ];

  const switchEnvironment = (envId) => {
    setCurrentEnvironment(envId);
  };

  const getEnvironment = () => {
    return environments.find((env) => env.id === currentEnvironment);
  };

  const value = {
    currentEnvironment,
    environments,
    switchEnvironment,
    getEnvironment,
  };

  return <EnvironmentContext.Provider value={value}>{children}</EnvironmentContext.Provider>;
};
