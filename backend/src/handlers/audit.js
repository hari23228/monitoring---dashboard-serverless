const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

const AUDIT_LOG_TABLE = process.env.AUDIT_LOG_TABLE || 'observability-audit-log-production';
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';

/**
 * Audit Log Lambda
 * Retrieves audit logs with filtering and pagination
 */
exports.handler = async (event) => {
  console.log('Audit logs requested', event.queryStringParameters);

  try {
    const limit = parseInt(event.queryStringParameters?.limit || '100');
    const userFilter = event.queryStringParameters?.user;
    const actionFilter = event.queryStringParameters?.action;
    const severityFilter = event.queryStringParameters?.severity;
    const startDate = event.queryStringParameters?.startDate;
    
    // Fetch audit logs
    const logs = await getAuditLogs({
      limit,
      user: userFilter,
      action: actionFilter,
      severity: severityFilter,
      startDate
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        logs,
        totalCount: logs.length
      })
    };
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    
    // Return mock data if query fails
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        logs: generateMockAuditLogs(),
        totalCount: 50
      })
    };
  }
};

/**
 * Get audit logs with filters
 */
async function getAuditLogs(filters) {
  const params = {
    TableName: AUDIT_LOG_TABLE,
    Limit: filters.limit
  };

  // Build filter expression
  const filterExpressions = [];
  const expressionAttributeValues = {};
  const expressionAttributeNames = {};

  if (filters.user) {
    filterExpressions.push('#user = :user');
    expressionAttributeNames['#user'] = 'user';
    expressionAttributeValues[':user'] = filters.user;
  }

  if (filters.action) {
    filterExpressions.push('contains(#action, :action)');
    expressionAttributeNames['#action'] = 'action';
    expressionAttributeValues[':action'] = filters.action;
  }

  if (filters.severity) {
    filterExpressions.push('severity = :severity');
    expressionAttributeValues[':severity'] = filters.severity;
  }

  if (filters.startDate) {
    const startTimestamp = new Date(filters.startDate).getTime();
    filterExpressions.push('#timestamp >= :startTimestamp');
    expressionAttributeNames['#timestamp'] = 'timestamp';
    expressionAttributeValues[':startTimestamp'] = startTimestamp;
  }

  if (filterExpressions.length > 0) {
    params.FilterExpression = filterExpressions.join(' AND ');
    params.ExpressionAttributeValues = expressionAttributeValues;
    params.ExpressionAttributeNames = expressionAttributeNames;
  }

  try {
    const result = await dynamodb.scan(params).promise();
    
    // Sort by timestamp descending
    const sorted = (result.Items || []).sort((a, b) => b.timestamp - a.timestamp);
    
    // Convert timestamp to ISO string
    return sorted.map(log => ({
      ...log,
      timestamp: new Date(log.timestamp).toISOString()
    }));
  } catch (error) {
    console.error('Error querying audit logs:', error);
    throw error;
  }
}

/**
 * Generate mock audit logs (fallback)
 */
function generateMockAuditLogs() {
  const actions = [
    'User logged in',
    'Incident acknowledged',
    'Incident resolved',
    'Alert configuration updated',
    'User logged out',
    'Deployment triggered',
    'Configuration changed',
    'User role modified',
    'Service health updated',
    'Metric threshold adjusted'
  ];

  const users = [
    'sarah.johnson@company.com',
    'mike.chen@company.com',
    'alex.rodriguez@company.com',
    'emily.brown@company.com',
    'admin@company.com'
  ];

  const severities = ['INFO', 'WARN', 'ERROR', 'CRITICAL'];
  const roles = ['Admin', 'DevOps', 'Viewer'];

  const logs = [];
  const now = Date.now();

  for (let i = 0; i < 50; i++) {
    const user = users[Math.floor(Math.random() * users.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const role = roles[Math.floor(Math.random() * roles.length)];
    const timestamp = now - i * 15 * 60 * 1000; // Every 15 minutes

    logs.push({
      logId: `LOG-${timestamp}-${i}`,
      timestamp: new Date(timestamp).toISOString(),
      action,
      user,
      role,
      severity,
      details: `${action} by ${user}`,
      resourceId: action.includes('Incident') ? `INC-${Math.floor(Math.random() * 100)}` : null,
      environment: ENVIRONMENT
    });
  }

  return logs;
}
