const AWS = require('aws-sdk');
const cloudwatchLogs = new AWS.CloudWatchLogs();

const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const LOG_GROUP = process.env.LOG_GROUP || `/aws/observability/${ENVIRONMENT}`;

/**
 * Logs Lambda
 * Fetches logs from CloudWatch Logs with search and filtering
 */
exports.handler = async (event) => {
  console.log('Logs requested', event.queryStringParameters);

  try {
    const searchQuery = event.queryStringParameters?.search || '';
    const timeRange = event.queryStringParameters?.timeRange || '1hour';
    const severity = event.queryStringParameters?.severity;
    const limit = parseInt(event.queryStringParameters?.limit || '200');
    
    const timeConfig = getTimeConfig(timeRange);
    
    // Build filter pattern
    let filterPattern = '';
    if (searchQuery) {
      filterPattern = searchQuery;
    }
    if (severity) {
      filterPattern += ` "${severity.toUpperCase()}"`;
    }

    // Fetch logs
    const logs = await fetchLogs(LOG_GROUP, filterPattern, timeConfig, limit);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        logs,
        totalCount: logs.length,
        timeRange,
        searchQuery,
        severity
      })
    };
  } catch (error) {
    console.error('Error fetching logs:', error);
    
    // If CloudWatch fails, return mock data
    if (error.code === 'ResourceNotFoundException' || error.code === 'InvalidParameterException') {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          logs: generateMockLogs(),
          totalCount: 50,
          timeRange: event.queryStringParameters?.timeRange || '1hour',
          searchQuery: event.queryStringParameters?.search || '',
          warning: 'Mock data - CloudWatch log group not found'
        })
      };
    }
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};

/**
 * Get time configuration
 */
function getTimeConfig(timeRange) {
  const now = Date.now();
  
  const configs = {
    '15min': { startTime: now - 15 * 60 * 1000, endTime: now },
    '1hour': { startTime: now - 60 * 60 * 1000, endTime: now },
    '6hour': { startTime: now - 6 * 60 * 60 * 1000, endTime: now },
    '24hour': { startTime: now - 24 * 60 * 60 * 1000, endTime: now }
  };

  return configs[timeRange] || configs['1hour'];
}

/**
 * Fetch logs from CloudWatch Logs
 */
async function fetchLogs(logGroupName, filterPattern, timeConfig, limit) {
  const params = {
    logGroupName,
    startTime: timeConfig.startTime,
    endTime: timeConfig.endTime,
    limit,
    filterPattern: filterPattern || undefined,
    interleaved: true
  };

  try {
    const data = await cloudwatchLogs.filterLogEvents(params).promise();
    
    // Transform to frontend format
    return (data.events || []).map(event => ({
      timestamp: new Date(event.timestamp).toISOString(),
      message: event.message,
      severity: extractSeverity(event.message),
      service: extractService(event.message),
      logStream: event.logStreamName
    })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch (error) {
    console.error('CloudWatch filterLogEvents error:', error);
    throw error;
  }
}

/**
 * Extract severity from log message
 */
function extractSeverity(message) {
  const upperMessage = message.toUpperCase();
  
  if (upperMessage.includes('ERROR') || upperMessage.includes('FATAL')) return 'error';
  if (upperMessage.includes('WARN')) return 'warn';
  if (upperMessage.includes('INFO')) return 'info';
  if (upperMessage.includes('DEBUG')) return 'debug';
  
  return 'info';
}

/**
 * Extract service name from log message
 */
function extractService(message) {
  // Try to extract service from log format like [service-name]
  const match = message.match(/\[([a-zA-Z0-9-_]+)\]/);
  if (match) return match[1];
  
  // Default services
  const services = ['auth-service', 'payment-service', 'api-gateway', 'user-service'];
  return services[Math.floor(Math.random() * services.length)];
}

/**
 * Generate mock logs (fallback)
 */
function generateMockLogs() {
  const logs = [];
  const now = Date.now();
  const services = ['auth-service', 'payment-service', 'api-gateway', 'user-service', 'notification-service'];
  const severities = ['info', 'warn', 'error', 'debug'];
  
  const messages = {
    info: [
      'Request processed successfully',
      'User authentication completed',
      'Database connection established',
      'Cache hit for key: user_12345',
      'API response time: 145ms'
    ],
    warn: [
      'High memory usage detected: 85%',
      'Slow query detected: 2.5s',
      'Rate limit approaching for user: john@example.com',
      'Deprecated API endpoint called',
      'Cache miss - falling back to database'
    ],
    error: [
      'Database connection timeout',
      'Failed to process payment: insufficient funds',
      'Authentication failed: invalid token',
      'Service unavailable: downstream timeout',
      'Unhandled exception in request handler'
    ],
    debug: [
      'Query execution plan: INDEX_SCAN',
      'Cache lookup: miss',
      'Request headers: {Accept: application/json}',
      'Environment variable loaded: DB_HOST',
      'Thread pool size: 10/50'
    ]
  };

  for (let i = 0; i < 50; i++) {
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const service = services[Math.floor(Math.random() * services.length)];
    const messageList = messages[severity];
    const message = messageList[Math.floor(Math.random() * messageList.length)];
    
    logs.push({
      timestamp: new Date(now - i * 30000).toISOString(), // Every 30 seconds
      message: `[${service}] ${severity.toUpperCase()}: ${message}`,
      severity,
      service,
      logStream: `${service}/2024/01/15/${Math.floor(Math.random() * 5)}`
    });
  }
  
  return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}
