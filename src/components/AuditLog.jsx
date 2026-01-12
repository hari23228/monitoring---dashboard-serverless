import React from 'react';

const AuditLog = ({ logs, isLoading }) => {
  const getSeverityStyle = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800';
      case 'WARNING':
        return 'bg-yellow-100 text-yellow-800';
      case 'INFO':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionIcon = (action) => {
    if (action.includes('Alert')) return '[ALRT]';
    if (action.includes('Incident')) return '[WARN]';
    if (action.includes('Configuration')) return '[CONF]';
    if (action.includes('logged in')) return '[AUTH]';
    if (action.includes('Environment')) return '[ENV]';
    if (action.includes('restarted')) return '[SYNC]';
    return '[NOTE]';
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);

    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Audit & Activity Log</h2>
        <p className="text-sm text-gray-500 mt-1">
          Track all system actions and changes
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse flex space-x-4">
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No audit logs available
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start space-x-4 p-3 hover:bg-gray-50 rounded-lg transition-colors border border-gray-100"
                >
                  <div className="flex-shrink-0 text-2xl">
                    {getActionIcon(log.action)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium text-gray-900">
                        {log.action}
                      </p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${getSeverityStyle(log.severity)}`}>
                        {log.severity}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {log.user} • {formatTimestamp(log.timestamp)}
                    </p>
                    {log.details && (
                      <p className="text-xs text-gray-600 mt-1">{log.details}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{logs.length}</p>
            <p className="text-xs text-gray-500 uppercase">Total Events</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {logs.filter(l => l.action.includes('Incident')).length}
            </p>
            <p className="text-xs text-gray-500 uppercase">Incident Actions</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {logs.filter(l => l.action.includes('Configuration')).length}
            </p>
            <p className="text-xs text-gray-500 uppercase">Config Changes</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLog;
