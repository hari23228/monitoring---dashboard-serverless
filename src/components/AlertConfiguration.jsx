import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const AlertConfiguration = ({ configs, onUpdate, isLoading }) => {
  const { hasPermission } = useAuth();

  const handleToggle = (configId, enabled) => {
    if (hasPermission('configure')) {
      onUpdate(configId, { enabled: !enabled });
    }
  };

  const handleThresholdChange = (configId, field, value) => {
    if (hasPermission('configure')) {
      onUpdate(configId, { [field]: parseInt(value) });
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Alert Configuration</h2>
        <p className="text-sm text-gray-500 mt-1">
          Manage alert thresholds and notification rules
        </p>
        {!hasPermission('configure') && (
          <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded p-2">
            <p className="text-xs text-yellow-800">
              ⚠️ You have read-only access. Contact an administrator to modify settings.
            </p>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse h-20 bg-gray-200 rounded"></div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {configs.map((config) => (
            <div
              key={config.id}
              className={`border-2 rounded-lg p-4 transition-all ${
                config.enabled
                  ? 'border-blue-200 bg-blue-50'
                  : 'border-gray-200 bg-gray-50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleToggle(config.id, config.enabled)}
                    disabled={!hasPermission('configure')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      config.enabled ? 'bg-blue-600' : 'bg-gray-300'
                    } ${!hasPermission('configure') ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        config.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {config.metric}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Window: {config.timeWindow}
                    </p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  config.enabled 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {config.enabled ? 'ACTIVE' : 'DISABLED'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    [WARN] Warning Threshold
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      value={config.warningThreshold}
                      onChange={(e) =>
                        handleThresholdChange(config.id, 'warningThreshold', e.target.value)
                      }
                      disabled={!hasPermission('configure') || !config.enabled}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    />
                    <span className="text-sm text-gray-500 whitespace-nowrap">
                      {config.metric.includes('Usage') ? '%' : 
                       config.metric.includes('Time') ? 'ms' : ''}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-2">
                    [CRIT] Critical Threshold
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      value={config.criticalThreshold}
                      onChange={(e) =>
                        handleThresholdChange(config.id, 'criticalThreshold', e.target.value)
                      }
                      disabled={!hasPermission('configure') || !config.enabled}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                    />
                    <span className="text-sm text-gray-500 whitespace-nowrap">
                      {config.metric.includes('Usage') ? '%' : 
                       config.metric.includes('Time') ? 'ms' : ''}
                    </span>
                  </div>
                </div>
              </div>

              {config.enabled && (
                <div className="mt-3 flex items-center space-x-4 text-xs">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                    <span className="text-gray-600">
                      Alert if &gt; {config.warningThreshold}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded"></div>
                    <span className="text-gray-600">
                      Critical if &gt; {config.criticalThreshold}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlertConfiguration;
