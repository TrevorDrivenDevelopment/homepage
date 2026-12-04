#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { HomepageStack } from '../stacks/homepage-stack';
import { EmailStack } from '../stacks/email-stack';

const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'us-east-2',
};

new HomepageStack(app, 'HomepageStack', {
  env,
  description: 'Homepage Backend API Services (CDK)',
  tags: {
    Project: 'Homepage',
    Environment: app.node.tryGetContext('environment') || 'prod',
    ManagedBy: 'CDK',
  },
});

// Email forwarding for the domain. The inbox comes from context so it stays out of this
// public repo: CI passes the EMAIL_FORWARD_TO secret (see DEPLOYMENT.md).
const forwardTo = app.node.tryGetContext('forwardTo');
if (forwardTo) {
  new EmailStack(app, 'EmailStack', {
    env,
    description: 'Forwards mail for trevordrivendevelopment.com (SES)',
    domain: 'trevordrivendevelopment.com',
    hostedZoneId: 'Z06600031N2NVS649EOKR',
    addresses: ['support'],
    forwardTo,
    tags: { Project: 'Homepage', ManagedBy: 'CDK' },
  });
}

app.synth();
