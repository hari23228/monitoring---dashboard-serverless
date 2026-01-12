import React from 'react';

const ServiceHealthMap = ({ services, isLoading, onServiceClick }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500 border-green-600';
      case 'degraded':
        return 'bg-yellow-500 border-yellow-600';
      case 'down':
        return 'bg-red-500 border-red-600';
      default:
        return 'bg-gray-500 border-gray-600';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'healthy':
        return 'text-green-700';
      case 'degraded':
        return 'text-yellow-700';
      case 'down':
        return 'text-red-700';
      default:
        return 'text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Service Health Map</h2>
        <p className="text-sm text-gray-500 mt-1">
          Real-time status of microservices
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-32 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {services.map((service) => (
            <div
              key={service.id}
              onClick={() => onServiceClick && onServiceClick(service)}
              className="cursor-pointer transform transition-all hover:scale-105 hover:shadow-lg"
            >
              <div className={`rounded-lg border-2 p-4 ${getStatusColor(service.status)} bg-opacity-10`}>
                {/* Status Indicator */}
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(service.status)}`}></div>
                  <span className={`text-xs font-semibold uppercase ${getStatusText(service.status)}`}>
                    {service.status}
                  </span>
                </div>

                {/* Service Name */}
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {service.name}
                </h3>

                {/* Metrics */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Errors</span>
                    <span className={`text-sm font-semibold ${
                      service.errorCount > 20 ? 'text-red-600' : 
                      service.errorCount > 5 ? 'text-yellow-600' : 
                      'text-green-600'
                    }`}>
                      {service.errorCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Uptime</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {service.uptime}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Response</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {service.responseTime}ms
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="text-gray-600">Healthy</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <span className="text-gray-600">Degraded</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-gray-600">Down</span>
        </div>
      </div>
    </div>
  );
};

export default ServiceHealthMap;
