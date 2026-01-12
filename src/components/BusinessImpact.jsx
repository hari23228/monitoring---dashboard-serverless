import React from 'react';

const BusinessImpact = ({ data, isLoading }) => {
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  const metrics = [
    {
      label: 'Failed Requests',
      value: data?.failedRequests || 0,
      format: formatNumber,
      icon: 'X',
      color: 'red'
    },
    {
      label: 'Users Impacted',
      value: data?.estimatedUsersImpacted || 0,
      format: formatNumber,
      icon: 'U',
      color: 'orange'
    },
    {
      label: 'Error Percentage',
      value: `${data?.errorPercentage || 0}%`,
      format: (v) => v,
      icon: '%',
      color: 'yellow'
    },
    {
      label: 'Transactions Affected',
      value: data?.transactionsAffected || 0,
      format: formatNumber,
      icon: '$',
      color: 'purple'
    },
    {
      label: 'Revenue Impact',
      value: data?.revenueImpact || 0,
      format: formatCurrency,
      icon: '$',
      color: 'green'
    }
  ];

  const getColorClass = (color) => {
    const colors = {
      red: 'bg-red-50 border-red-200 text-red-700',
      orange: 'bg-orange-50 border-orange-200 text-orange-700',
      yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
      purple: 'bg-purple-50 border-purple-200 text-purple-700',
      green: 'bg-green-50 border-green-200 text-green-700'
    };
    return colors[color] || 'bg-gray-50 border-gray-200 text-gray-700';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Business Impact Dashboard</h2>
        <p className="text-sm text-gray-500 mt-1">
          Connecting engineering metrics to business outcomes
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-24 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {metrics.map((metric, index) => (
            <div
              key={index}
              className={`rounded-lg border-2 p-4 ${getColorClass(metric.color)}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{metric.icon}</span>
              </div>
              <p className="text-xs font-medium uppercase tracking-wide opacity-75 mb-1">
                {metric.label}
              </p>
              <p className="text-2xl font-bold">
                {metric.format(metric.value)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Alert Section */}
      {data && parseFloat(data.errorPercentage) > 2 && (
        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Critical Business Impact Detected
              </h3>
              <p className="mt-1 text-sm text-red-700">
                Error rate exceeds acceptable threshold. Immediate action recommended to minimize customer impact.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BusinessImpact;
