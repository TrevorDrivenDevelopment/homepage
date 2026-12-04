import * as cdk from 'aws-cdk-lib';
import * as cr from 'aws-cdk-lib/custom-resources';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ses from 'aws-cdk-lib/aws-ses';
import * as actions from 'aws-cdk-lib/aws-ses-actions';
import { Construct } from 'constructs';
import * as path from 'path';

export interface EmailStackProps extends cdk.StackProps {
  domain: string;
  hostedZoneId: string;
  /** Local parts that forward, e.g. `support` for support@domain. */
  addresses: string[];
  /** Where mail goes. Passed at deploy time so it never lands in this (public) repo. */
  forwardTo: string;
}

/**
 * Forwards mail sent to addresses on the domain to a personal inbox.
 *
 * SES receives it (MX record), stores the raw message in S3, and a Lambda re-sends it to
 * `forwardTo` from the same address, with Reply-To set to the original sender.
 * While the SES account is in the sandbox, `forwardTo` must be a verified identity: this
 * stack creates it, and SES emails a confirmation link to that inbox.
 */
export class EmailStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EmailStackProps) {
    super(scope, id, props);
    const { domain, addresses, forwardTo } = props;

    const zone = route53.PublicHostedZone.fromHostedZoneAttributes(this, 'Zone', {
      hostedZoneId: props.hostedZoneId,
      zoneName: domain,
    });

    // Sending: DKIM records and a custom MAIL FROM, so forwarded mail passes SPF and DMARC.
    new ses.EmailIdentity(this, 'DomainIdentity', {
      identity: ses.Identity.publicHostedZone(zone),
      mailFromDomain: `mail.${domain}`,
    });
    new ses.EmailIdentity(this, 'ForwardToIdentity', {
      identity: ses.Identity.email(forwardTo),
    });
    new route53.TxtRecord(this, 'Dmarc', {
      zone,
      recordName: '_dmarc',
      values: ['v=DMARC1; p=none;'],
    });

    // Receiving.
    new route53.MxRecord(this, 'Mx', {
      zone,
      values: [{ priority: 10, hostName: `inbound-smtp.${this.region}.amazonaws.com` }],
    });

    const bucket = new s3.Bucket(this, 'InboundMail', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      lifecycleRules: [{ expiration: cdk.Duration.days(30) }],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    const prefix = 'inbound/';

    const forwarder = new lambda.Function(this, 'Forwarder', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../email-forwarder')),
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET: bucket.bucketName,
        PREFIX: prefix,
        FORWARD_TO: forwardTo,
        DOMAIN: domain,
      },
    });
    bucket.grantRead(forwarder);
    forwarder.addToRolePolicy(new iam.PolicyStatement({
      actions: ['ses:SendRawEmail', 'ses:SendEmail'],
      resources: [`arn:aws:ses:${this.region}:${this.account}:identity/*`],
    }));

    const ruleSet = new ses.ReceiptRuleSet(this, 'RuleSet', {
      receiptRuleSetName: 'forwarding',
    });
    ruleSet.addRule('Forward', {
      recipients: addresses.map((a) => `${a}@${domain}`),
      scanEnabled: true,
      tlsPolicy: ses.TlsPolicy.OPTIONAL,
      actions: [
        new actions.S3({ bucket, objectKeyPrefix: prefix }),
        new actions.Lambda({ function: forwarder, invocationType: actions.LambdaInvocationType.EVENT }),
      ],
    });

    // A rule set does nothing until it's the active one.
    const sdkCall = (name: string | null): cr.AwsSdkCall => ({
      service: 'SES',
      action: 'setActiveReceiptRuleSet',
      parameters: name ? { RuleSetName: name } : {},
      physicalResourceId: cr.PhysicalResourceId.of('active-receipt-rule-set'),
    });
    const activate = new cr.AwsCustomResource(this, 'ActivateRuleSet', {
      onCreate: sdkCall(ruleSet.receiptRuleSetName),
      onUpdate: sdkCall(ruleSet.receiptRuleSetName),
      onDelete: sdkCall(null),
      policy: cr.AwsCustomResourcePolicy.fromStatements([
        new iam.PolicyStatement({ actions: ['ses:SetActiveReceiptRuleSet'], resources: ['*'] }),
      ]),
      installLatestAwsSdk: false,
    });
    activate.node.addDependency(ruleSet);

    new cdk.CfnOutput(this, 'Addresses', { value: addresses.map((a) => `${a}@${domain}`).join(', ') });
  }
}
