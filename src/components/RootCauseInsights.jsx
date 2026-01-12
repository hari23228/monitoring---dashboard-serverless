import React from 'react';

const RootCauseInsights = ({ insights, incident, isLoading }) => {
  if (!incident) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800">Root Cause Insights</h3>
        <p className="text-sm text-gray-500 mt-2">
          Select an incident to view root cause analysis
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Root Cause Insights</h3>
        <p className="text-sm text-gray-500 mt-1">
          Automated correlation analysis for {incident.id}
        </p>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      ) : insights ? (
        <div className="space-y-4">
          {/* Metric Correlation */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-3">
              [METR] Metric Correlation
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-600">Error Rate Before</p>
                <p className="text-2xl font-bold text-gray-900">
                  {insights.errorRateBefore}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Error Rate During</p>
                <p className="text-2xl font-bold text-red-600">
                  {insights.errorRateAfter}
                  <span className="text-sm ml-2">
                    (+{insights.errorRateAfter - insights.errorRateBefore})
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* System Resource Spikes */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-yellow-900 mb-3">
              [!] Resource Anomalies
            </h4>
            <div className="space-y-2">
              {insights.cpuSpike && (
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-yellow-800">CPU spike detected during incident window</span>
                </div>
              )}
              {insights.memorySpike && (
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="text-sm text-yellow-800">Memory spike detected during incident window</span>
                </div>
              )}
              {!insights.cpuSpike && !insights.memorySpike && (
                <p className="text-sm text-gray-600">No significant resource anomalies detected</p>
              )}
            </div>
          </div>

          {/* Top Errors */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-red-900 mb-3">
              [ERR] Most Frequent Errors
            </h4>
            <ul className="space-y-2">
              {insights.topErrors.map((error, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <span className="flex-shrink-0 w-5 h-5 bg-red-200 text-red-800 rounded-full flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="text-sm text-red-900 font-mono">{error}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Correlated Events */}
          {insights.correlatedEvents && insights.correlatedEvents.length > 0 && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-purple-900 mb-3">
                [LINK] Correlated Events
              </h4>
              <ul className="space-y-2">
                {insights.correlatedEvents.map((event, index) => (
                  <li key={index} className="flex items-start space-x-2">
                    <svg className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <span className="text-sm text-purple-900">{event}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-green-900 mb-3">
              [INFO] Recommendations
            </h4>
            <ul className="space-y-2 text-sm text-green-900">
              <li className="flex items-start space-x-2">
                <span>•</span>
                <span>Review recent deployments or configuration changes</span>
              </li>
              <li className="flex items-start space-x-2">
                <span>•</span>
                <span>Check database connection pool settings</span>
              </li>
              <li className="flex items-start space-x-2">
                <span>•</span>
                <span>Verify external service dependencies</span>
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500">No insights available for this incident</p>
      )}
    </div>
  );
};

export default RootCauseInsights;
