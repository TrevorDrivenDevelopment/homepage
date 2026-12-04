#!/bin/bash
# Makes CloudFront answer deep links (e.g. /applications, /event-horizon-buffet/privacy)
# with index.html, so the SolidJS router can render them. Without this, S3 returns 403 for
# any path that isn't a real file. Safe to run more than once.
#
#   backend/scripts/cloudfront-spa-fallback.sh [distribution id]
set -euo pipefail
ID=${1:-E2LJ3YRPZS3UK4}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

aws cloudfront get-distribution-config --id "$ID" > "$TMP/current.json"
ETAG=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['ETag'])" "$TMP/current.json")
python3 - "$TMP/current.json" "$TMP/new.json" <<'EOF'
import json, sys
config = json.load(open(sys.argv[1]))['DistributionConfig']
items = [{'ErrorCode': code, 'ResponsePagePath': '/index.html', 'ResponseCode': '200',
          'ErrorCachingMinTTL': 10} for code in (403, 404)]
config['CustomErrorResponses'] = {'Quantity': len(items), 'Items': items}
json.dump(config, open(sys.argv[2], 'w'))
EOF
aws cloudfront update-distribution --id "$ID" --if-match "$ETAG" \
  --distribution-config "file://$TMP/new.json" --query 'Distribution.Status' --output text
echo "Updated $ID; changes take a few minutes to reach every edge location."
