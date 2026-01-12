const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();
const { v4: uuidv4 } = require('uuid');

const INCIDENTS_TABLE = process.env.INCIDENTS_TABLE || 'observability-incidents-production';
const AUDIT_LOG_TABLE = process.env.AUDIT_LOG_TABLE || 'observability-audit-log-production';
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';

/**
 * Incidents Lambda
 * Handles CRUD operations for incidents
 */
exports.handler = async (event) => {
  console.log('Incidents request:', {
    method: event.httpMethod,
    path: event.path,
    pathParameters: event.pathParameters
  });

  const userRole = event.headers?.['x-user-role'] || 'Viewer';
  const userEmail = event.headers?.['x-user-email'] || 'unknown@company.com';
  const environment = event.headers?.['x-environment'] || ENVIRONMENT;

  try {
    // Route based on HTTP method and path
    if (event.httpMethod === 'GET' && !event.pathParameters) {
      // GET /incidents
      return await listIncidents(event.queryStringParameters, environment);
    } else if (event.httpMethod === 'POST' && event.path.includes('/acknowledge')) {
      // POST /incidents/{id}/acknowledge
      return await acknowledgeIncident(event.pathParameters.id, userRole, userEmail);
    } else if (event.httpMethod === 'POST' && event.path.includes('/resolve')) {
      // POST /incidents/{id}/resolve
      const body = JSON.parse(event.body);
      return await resolveIncident(event.pathParameters.id, body.resolution, userRole, userEmail);
    } else if (event.httpMethod === 'POST' && event.path.includes('/notes')) {
      // POST /incidents/{id}/notes
      const body = JSON.parse(event.body);
      return await addNote(event.pathParameters.id, body.note, userRole, userEmail);
    } else {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Route not found' })
      };
    }
  } catch (error) {
    console.error('Error handling incident request:', error);
    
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
 * List incidents with optional status filter
 */
async function listIncidents(queryParams, environment) {
  const status = queryParams?.status;
  
  let params = {
    TableName: INCIDENTS_TABLE
  };

  // If status filter provided, use GSI
  if (status && status !== 'all') {
    params = {
      TableName: INCIDENTS_TABLE,
      IndexName: 'status-startTime-index',
      KeyConditionExpression: '#status = :status',
      ExpressionAttributeNames: {
        '#status': 'status'
      },
      ExpressionAttributeValues: {
        ':status': status
      },
      ScanIndexForward: false // Sort by startTime descending
    };
    
    const result = await dynamodb.query(params).promise();
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(result.Items || [])
    };
  } else {
    // Scan all incidents
    const result = await dynamodb.scan(params).promise();
    
    // Sort by startTime descending
    const sorted = (result.Items || []).sort((a, b) => 
      new Date(b.startTime) - new Date(a.startTime)
    );
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(sorted)
    };
  }
}

/**
 * Acknowledge an incident
 */
async function acknowledgeIncident(incidentId, userRole, userEmail) {
  // Check permissions
  if (!['Admin', 'DevOps'].includes(userRole)) {
    return {
      statusCode: 403,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Insufficient permissions. Requires Admin or DevOps role.'
      })
    };
  }

  const params = {
    TableName: INCIDENTS_TABLE,
    Key: { incidentId },
    UpdateExpression: 'SET #status = :status, acknowledgedBy = :user, acknowledgedAt = :time, updatedAt = :updatedAt',
    ExpressionAttributeNames: {
      '#status': 'status'
    },
    ExpressionAttributeValues: {
      ':status': 'ACKNOWLEDGED',
      ':user': userEmail,
      ':time': new Date().toISOString(),
      ':updatedAt': Date.now()
    },
    ReturnValues: 'ALL_NEW'
  };

  const result = await dynamodb.update(params).promise();
  
  // Create audit log
  await createAuditLog({
    action: 'Incident acknowledged',
    user: userEmail,
    role: userRole,
    resourceId: incidentId,
    details: `Incident ${incidentId} acknowledged by ${userEmail}`
  });

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      incident: result.Attributes
    })
  };
}

/**
 * Resolve an incident
 */
async function resolveIncident(incidentId, resolution, userRole, userEmail) {
  // Check permissions
  if (!['Admin', 'DevOps'].includes(userRole)) {
    return {
      statusCode: 403,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Insufficient permissions. Requires Admin or DevOps role.'
      })
    };
  }

  const now = new Date().toISOString();

  const params = {
    TableName: INCIDENTS_TABLE,
    Key: { incidentId },
    UpdateExpression: 'SET #status = :status, resolvedBy = :user, resolvedAt = :time, endTime = :endTime, resolution = :resolution, updatedAt = :updatedAt',
    ExpressionAttributeNames: {
      '#status': 'status'
    },
    ExpressionAttributeValues: {
      ':status': 'RESOLVED',
      ':user': userEmail,
      ':time': now,
      ':endTime': now,
      ':resolution': resolution,
      ':updatedAt': Date.now()
    },
    ReturnValues: 'ALL_NEW'
  };

  const result = await dynamodb.update(params).promise();
  
  // Create audit log
  await createAuditLog({
    action: 'Incident resolved',
    user: userEmail,
    role: userRole,
    resourceId: incidentId,
    details: `Incident ${incidentId} resolved: ${resolution}`
  });

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      incident: result.Attributes
    })
  };
}

/**
 * Add note to incident
 */
async function addNote(incidentId, note, userRole, userEmail) {
  const noteEntry = {
    timestamp: new Date().toISOString(),
    user: userEmail,
    note: note
  };

  const params = {
    TableName: INCIDENTS_TABLE,
    Key: { incidentId },
    UpdateExpression: 'SET notes = list_append(if_not_exists(notes, :empty_list), :note), updatedAt = :updatedAt',
    ExpressionAttributeValues: {
      ':note': [noteEntry],
      ':empty_list': [],
      ':updatedAt': Date.now()
    },
    ReturnValues: 'ALL_NEW'
  };

  const result = await dynamodb.update(params).promise();

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      incident: result.Attributes
    })
  };
}

/**
 * Create audit log entry
 */
async function createAuditLog(logData) {
  const params = {
    TableName: AUDIT_LOG_TABLE,
    Item: {
      logId: uuidv4(),
      timestamp: Date.now(),
      action: logData.action,
      user: logData.user,
      role: logData.role,
      details: logData.details,
      severity: 'INFO',
      resourceId: logData.resourceId,
      environment: ENVIRONMENT
    }
  };

  await dynamodb.put(params).promise();
}
