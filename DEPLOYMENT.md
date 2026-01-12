# Deployment Guide

Complete guide for deploying the Enterprise Observability Console to AWS.

## 📋 Prerequisites

### Required Tools
- **AWS CLI** (v2.x or higher) - [Installation Guide](https://aws.amazon.com/cli/)
- **AWS SAM CLI** (v1.100.0 or higher) - [Installation Guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html)
- **Node.js** (v18.x or higher) - [Download](https://nodejs.org/)
- **npm** or **yarn**

### AWS Account Requirements
- Active AWS Account
- IAM user with appropriate permissions:
  - Lambda (create, update, delete functions)
  - API Gateway (create, manage APIs)
  - DynamoDB (create, manage tables)
  - CloudFormation (create, update stacks)
  - S3 (create buckets, upload objects)
  - IAM (create roles and policies)
  - CloudWatch (create alarms, read metrics/logs)
  - SNS (create topics, publish messages)

### AWS CLI Configuration
```bash
aws configure
# Enter your AWS Access Key ID
# Enter your AWS Secret Access Key
# Default region: us-east-1
# Default output format: json
```

## 🚀 Backend Deployment

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
cd src/handlers
npm install
cd ../..
```

### Step 2: Build SAM Application

```bash
sam build
```

Expected output:
```
Build Succeeded
Built Artifacts  : .aws-sam/build
Built Template   : .aws-sam/build/template.yaml
```

### Step 3: Deploy with SAM

#### First Time Deployment (Guided)
```bash
sam deploy --guided
```

You'll be prompted for:
- **Stack Name**: `observability-backend` (or your choice)
- **AWS Region**: `us-east-1` (or your preferred region)
- **Parameter Environment**: `production` (or `staging`, `development`)
- **Parameter CloudWatchNamespace**: `ObservabilityPlatform`
- **Confirm changes before deploy**: `Y`
- **Allow SAM CLI IAM role creation**: `Y`
- **Disable rollback**: `N`
- **Save arguments to config**: `Y`

#### Subsequent Deployments
```bash
sam deploy
```

### Step 4: Get API Gateway URL

After successful deployment, SAM will output your API Gateway URL:
```
Outputs:
  ApiGatewayUrl: https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/production/
```

**Save this URL** - you'll need it for frontend configuration.

### Step 5: Verify Backend

Test the health endpoint:
```bash
curl https://YOUR-API-GATEWAY-URL/production/health
```

Expected response:
```json
{
  "serverStatus": "Running",
  "errorRate": 0,
  "cpuUsage": 45,
  "lastAlertTime": "2026-01-12T12:00:00Z"
}
```

## 🌐 Frontend Deployment

### Option A: Deploy to S3 (Recommended)

#### Step 1: Configure API Endpoint

Edit `src/services/api.js`:
```javascript
const API_BASE_URL = 'https://YOUR-API-GATEWAY-URL/production';
```

#### Step 2: Build Frontend

```bash
cd monitoring-dashboard
npm install
npm run build
```

This creates optimized production files in `dist/` folder.

#### Step 3: Create S3 Bucket

```bash
# Create bucket (must be globally unique name)
aws s3 mb s3://your-unique-bucket-name --region us-east-1

# Configure for static website hosting
aws s3 website s3://your-unique-bucket-name \
  --index-document index.html \
  --error-document index.html
```

#### Step 4: Disable Block Public Access

```bash
aws s3api put-public-access-block \
  --bucket your-unique-bucket-name \
  --public-access-block-configuration \
  "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
```

#### Step 5: Apply Bucket Policy

Create `bucket-policy.json`:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::your-unique-bucket-name/*"
    }
  ]
}
```

Apply the policy:
```bash
aws s3api put-bucket-policy \
  --bucket your-unique-bucket-name \
  --policy file://bucket-policy.json
```

#### Step 6: Upload Files

```bash
aws s3 sync dist/ s3://your-unique-bucket-name --delete
```

#### Step 7: Access Your Application

Your website URL:
```
http://your-unique-bucket-name.s3-website-us-east-1.amazonaws.com
```

### Option B: Deploy to CloudFront (Production)

For HTTPS and better performance:

```bash
# Create CloudFront distribution (using AWS Console or CLI)
# Point origin to your S3 bucket
# Configure custom domain with Route 53 (optional)
# Add SSL certificate from ACM (optional)
```

## 🔔 Configure SNS Email Notifications

### Subscribe to Critical Alerts

```bash
aws sns subscribe \
  --topic-arn arn:aws:sns:REGION:ACCOUNT-ID:observability-critical-alerts-production \
  --protocol email \
  --notification-endpoint your-email@example.com
```

### Subscribe to Warning Alerts

```bash
aws sns subscribe \
  --topic-arn arn:aws:sns:REGION:ACCOUNT-ID:observability-warnings-production \
  --protocol email \
  --notification-endpoint your-email@example.com
```

**Important**: Check your email and confirm the subscription by clicking the link.

### Test Notifications

```bash
aws sns publish \
  --topic-arn arn:aws:sns:REGION:ACCOUNT-ID:observability-critical-alerts-production \
  --subject "Test Alert" \
  --message "Testing SNS notifications"
```

## 📊 Populate Initial Data

### Publish Test Metrics

```bash
# Error count metric
aws cloudwatch put-metric-data \
  --namespace ObservabilityPlatform/production \
  --metric-name ErrorCount \
  --value 42

# CPU usage metric
aws cloudwatch put-metric-data \
  --namespace ObservabilityPlatform/production \
  --metric-name CPUUtilization \
  --value 65.5

# Memory usage metric
aws cloudwatch put-metric-data \
  --namespace ObservabilityPlatform/production \
  --metric-name MemoryUtilization \
  --value 78.2
```

### Create Test Logs

```bash
aws logs create-log-group --log-group-name /aws/observability/production
```

## 🔍 Verification Checklist

- [ ] Backend API responds to health check
- [ ] All Lambda functions deployed successfully
- [ ] DynamoDB tables created
- [ ] SNS topics created and subscriptions confirmed
- [ ] Frontend loads without errors
- [ ] API calls from frontend return data
- [ ] Metrics display on dashboard
- [ ] Alerts can be triggered and received
- [ ] Incidents can be created and managed

## 🛠️ Troubleshooting

### Backend Issues

**Lambda function errors:**
```bash
# View logs
sam logs --stack-name observability-backend --tail

# Or view specific function
aws logs tail /aws/lambda/observability-health-production --follow
```

**SAM deployment fails:**
- Check IAM permissions
- Verify AWS CLI is configured correctly
- Ensure stack name is unique
- Check CloudFormation events for specific errors

### Frontend Issues

**API calls fail (CORS errors):**
- Verify API Gateway URL in `src/services/api.js`
- Check API Gateway CORS configuration in `template.yaml`

**Build errors:**
```bash
# Clear cache and rebuild
rm -rf node_modules dist
npm install
npm run build
```

## 🔄 Updates and Maintenance

### Update Backend

```bash
cd backend
# Make changes to Lambda functions or template.yaml
sam build
sam deploy
```

### Update Frontend

```bash
# Make changes to React components
npm run build
aws s3 sync dist/ s3://your-bucket-name --delete
```

### View CloudFormation Stack

```bash
aws cloudformation describe-stacks --stack-name observability-backend
```

### Monitor Costs

```bash
# View Lambda invocations
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Invocations \
  --start-time 2026-01-01T00:00:00Z \
  --end-time 2026-01-31T23:59:59Z \
  --period 86400 \
  --statistics Sum
```

## 🗑️ Cleanup / Deletion

To remove all resources:

```bash
# Delete backend stack (Lambda, API Gateway, DynamoDB, SNS, IAM roles)
aws cloudformation delete-stack --stack-name observability-backend

# Delete S3 bucket
aws s3 rm s3://your-bucket-name --recursive
aws s3 rb s3://your-bucket-name

# Delete CloudWatch log groups
aws logs delete-log-group --log-group-name /aws/lambda/observability-health-production
# Repeat for all log groups

# Delete SAM managed bucket
aws cloudformation delete-stack --stack-name aws-sam-cli-managed-default
```

## 📚 Additional Resources

- [AWS SAM Documentation](https://docs.aws.amazon.com/serverless-application-model/)
- [API Gateway Documentation](https://docs.aws.amazon.com/apigateway/)
- [Lambda Best Practices](https://docs.aws.amazon.com/lambda/latest/dg/best-practices.html)
- [DynamoDB Documentation](https://docs.aws.amazon.com/dynamodb/)
- [CloudWatch Documentation](https://docs.aws.amazon.com/cloudwatch/)

## 🆘 Support

If you encounter issues:
1. Check CloudWatch Logs for errors
2. Review CloudFormation events
3. Verify IAM permissions
4. Check this troubleshooting guide
5. Open a GitHub issue with error details

---

**Happy Deploying! 🚀**
