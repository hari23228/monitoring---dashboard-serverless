import React, { useState, useRef, useEffect } from 'react';

const LogViewer = ({ logs, isLoading, onFilterChange, selectedService }) => {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [jumpToTime, setJumpToTime] = useState('');
  const logContainerRef = useRef(null);

  const getLevelStyle = (level) => {
    switch (level) {
      case 'ERROR':
        return 'text-red-400 bg-red-900 bg-opacity-20';
      case 'WARN':
        return 'text-yellow-400';
      case 'INFO':
        return 'text-blue-400';
      case 'DEBUG':
        return 'text-gray-500';
      default:
        return 'text-gray-300';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  };

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    if (onFilterChange) {
      onFilterChange(newFilter);
    }
  };

  const handleJumpToTime = () => {
    if (!jumpToTime || !logContainerRef.current) return;
    
    const targetTime = new Date(jumpToTime).getTime();
    const logElements = logContainerRef.current.querySelectorAll('[data-timestamp]');
    
    for (let i = 0; i < logElements.length; i++) {
      const logTime = new Date(logElements[i].dataset.timestamp).getTime();
      if (logTime >= targetTime) {
        logElements[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
        logElements[i].classList.add('highlight-log');
        setTimeout(() => {
          logElements[i].classList.remove('highlight-log');
        }, 2000);
        break;
      }
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesFilter = filter === 'all' || log.level === filter;
    const matchesSearch = !searchTerm || log.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesService = !selectedService || log.service === selectedService;
    return matchesFilter && matchesSearch && matchesService;
  });

  const filterButtons = [
    { label: 'All', value: 'all' },
    { label: 'INFO', value: 'INFO' },
    { label: 'ERROR', value: 'ERROR' },
    { label: 'WARN', value: 'WARN' },
    { label: 'DEBUG', value: 'DEBUG' },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Intelligent Log Explorer</h2>
            <p className="text-xs text-gray-500 mt-1">
              {filteredLogs.length} of {logs.length} logs
              {selectedService && ` • Filtered by: ${selectedService}`}
            </p>
          </div>
          <div className="flex space-x-2">
            {filterButtons.map((btn) => (
              <button
                key={btn.value}
                onClick={() => handleFilterChange(btn.value)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  filter === btn.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search and Jump Controls */}
        <div className="flex space-x-3">
          <div className="flex-1">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search logs..."
              className="w-full px-4 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex space-x-2">
            <input
              type="datetime-local"
              value={jumpToTime}
              onChange={(e) => setJumpToTime(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleJumpToTime}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              Jump
            </button>
          </div>
        </div>
      </div>

      <div 
        ref={logContainerRef}
        className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-xs"
      >
        <style>
          {`
            .highlight-log {
              animation: highlight 2s ease-in-out;
            }
            @keyframes highlight {
              0%, 100% { background-color: rgba(59, 130, 246, 0); }
              50% { background-color: rgba(59, 130, 246, 0.3); }
            }
          `}
        </style>
        {isLoading ? (
          <div className="text-gray-400">Loading logs...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-gray-400">No logs match your filters</div>
        ) : (
          filteredLogs.map((log) => (
            <div 
              key={log.id} 
              data-timestamp={log.timestamp}
              className={`text-gray-300 py-1 px-2 rounded transition-colors ${
                log.level === 'ERROR' ? 'bg-red-900 bg-opacity-20' : 'hover:bg-gray-800'
              }`}
            >
              <span className="text-gray-500">{formatTimestamp(log.timestamp)}</span>
              <span className={`ml-3 font-semibold ${getLevelStyle(log.level)}`}>
                [{log.level.padEnd(5)}]
              </span>
              <span className="ml-3">
                {searchTerm && log.message.toLowerCase().includes(searchTerm.toLowerCase()) ? (
                  <span dangerouslySetInnerHTML={{
                    __html: log.message.replace(
                      new RegExp(searchTerm, 'gi'),
                      match => `<mark class="bg-yellow-500 text-black">${match}</mark>`
                    )
                  }} />
                ) : (
                  log.message
                )}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Log Stats */}
      <div className="mt-4 grid grid-cols-4 gap-3">
        {['ERROR', 'WARN', 'INFO', 'DEBUG'].map(level => {
          const count = logs.filter(log => log.level === level).length;
          return (
            <div key={level} className="bg-gray-50 rounded p-2 text-center border border-gray-200">
              <p className="text-xs font-medium text-gray-600">{level}</p>
              <p className="text-lg font-bold text-gray-900">{count}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LogViewer;
