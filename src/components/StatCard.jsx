import React from 'react';

const StatCard = ({ title, value, status, isLoading }) => {
  const getStatusColor = () => {
    if (status === 'critical' || status === 'down') {
      return 'text-critical';
    } else if (status === 'warning') {
      return 'text-warning';
    } else if (status === 'healthy' || status === 'running') {
      return 'text-healthy';
    }
    return 'text-gray-700';
  };

  const getStatusBgColor = () => {
    if (status === 'critical' || status === 'down') {
      return 'bg-red-50 border-red-200';
    } else if (status === 'warning') {
      return 'bg-yellow-50 border-yellow-200';
    } else if (status === 'healthy' || status === 'running') {
      return 'bg-green-50 border-green-200';
    }
    return 'bg-white border-gray-200';
  };

  return (
    <div className={`rounded-lg border-2 p-6 shadow-sm transition-all ${getStatusBgColor()}`}>
      <h3 className="text-sm font-medium text-gray-600 uppercase tracking-wide mb-2">
        {title}
      </h3>
      {isLoading ? (
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-3/4"></div>
        </div>
      ) : (
        <div className={`text-3xl font-bold ${getStatusColor()}`}>
          {value}
        </div>
      )}
      {status && (
        <div className="mt-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            status === 'critical' || status === 'down' ? 'bg-red-100 text-red-800' :
            status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
            status === 'healthy' || status === 'running' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {status === 'running' ? '● Online' : 
             status === 'down' ? '● Offline' :
             status === 'critical' ? '● Critical' :
             status === 'warning' ? '● Warning' :
             status === 'healthy' ? '● Healthy' : '● Status Unknown'}
          </span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
