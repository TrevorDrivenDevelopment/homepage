#!/bin/bash
# Hardens the CloudFront distribution in front of the site. Safe to run more than once.
#
#   - Plain HTTP requests are redirected to HTTPS. With the "https-only" policy CloudFront
#     answered them with a 403, which the SPA fallback (cloudfront-spa-fallback.sh) turned
#     into index.html served over HTTP.
#   - Responses carry AWS's managed security headers (HSTS, X-Content-Type-Options,
#     X-Frame-Options: SAMEORIGIN, Referrer-Policy, X-XSS-Protection).
#
#   backend/scripts/cloudfront-security.sh [distribution id]
set -euo pipefail
ID=${1:-E2LJ3YRPZS3UK4}
# Managed-SecurityHeadersPolicy: the id is the same in every AWS account.
HEADERS_POLICY=67f7725c-6f97-4210-82d7-5512b31e9d03
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

aws cloudfront get-distribution-config --id "$ID" > "$TMP/current.json"
ETAG=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['ETag'])" "$TMP/current.json")
python3 - "$TMP/current.json" "$TMP/new.json" "$HEADERS_POLICY" <<'EOF'
import json, sys
config = json.load(open(sys.argv[1]))['DistributionConfig']
behaviors = [config['DefaultCacheBehavior']] + (config.get('CacheBehaviors', {}).get('Items') or [])
for behavior in behaviors:
    behavior['ViewerProtocolPolicy'] = 'redirect-to-https'
    # Keep a policy someone chose on purpose; only fill in a missing one.
    if not behavior.get('ResponseHeadersPolicyId'):
        behavior['ResponseHeadersPolicyId'] = sys.argv[3]
json.dump(config, open(sys.argv[2], 'w'))
EOF
aws cloudfront update-distribution --id "$ID" --if-match "$ETAG" \
  --distribution-config "file://$TMP/new.json" --query 'Distribution.Status' --output text
echo "Updated $ID; changes take a few minutes to reach every edge location."
