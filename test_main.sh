#!/bin/sh
# Local gate for the Boost X 20261217 entry. Run from anywhere.
set -u
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
NODE=${NODE:-node}
PASS=0; FAIL=0
ok() { if [ "$1" -eq 0 ]; then PASS=$((PASS+1)); echo "PASS $2"; else FAIL=$((FAIL+1)); echo "FAIL $2"; fi; }

OUT1=$("$NODE" "$DIR/main.ts" 2>/dev/null); ok $? "main.ts runs from repo dir"
OUT2=$(cd / && "$NODE" "$DIR/main.ts" 2>/dev/null); ok $? "bare run from cwd /"
[ "$OUT1" = "$OUT2" ]; ok $? "two runs identical"
echo "$OUT1" | grep -q '"postCount": 4'; ok $? "four posts summarised"
echo "$OUT1" | grep -q '"account": "srjdnn16"'; ok $? "single account srjdnn16"
echo "$OUT1" | grep -q 'boost-x-daily-20261217-2000'; ok $? "competition slug present"

TMP=$(mktemp -d)
MAKEFUN_OUTPUT_DIR="$TMP" "$NODE" "$DIR/main.ts" >/dev/null 2>&1
[ -f "$TMP/summary.json" ]; ok $? "MAKEFUN_OUTPUT_DIR writes summary.json"
rm -rf "$TMP"

python3 - "$DIR/POSTS.json" <<'PY'
import json, re, sys
posts = json.load(open(sys.argv[1]))["posts"]
assert len(posts) == 4, posts
assert len(set(posts)) == 4
for u in posts:
    assert re.fullmatch(r"https://x\.com/srjdnn16/status/\d+", u), u
print("posts json ok")
PY
ok $? "POSTS.json shape"

grep -q 'make.fun/badge/boost-x-daily-20261217-2000.svg' "$DIR/README.md"; ok $? "README badge 1 live"
grep -q 'sixthin016/boost-x-daily-20261217-2000/rank.svg' "$DIR/README.md"; ok $? "README rank badge live"
grep -q 'sixthin016/boost-x-daily-20261217-2000/reward.svg' "$DIR/README.md"; ok $? "README reward badge live"
grep -q 'make.fun/bounty/boost-x-daily-20261217-2000' "$DIR/README.md"; ok $? "README bounty link"
grep -q 'ref=wffmhs5a' "$DIR/README.md"; ok $? "README referral footer"
grep -qi 'shields.io' "$DIR/README.md" && ok 1 "no shields.io badge" || ok 0 "no shields.io badge"
grep -q 'SPDX-License-Identifier: MIT' "$DIR/LICENSE"; ok $? "LICENSE MIT SPDX"
python3 -c "import json,sys; json.load(open(sys.argv[1]))" "$DIR/package.json"; ok $? "package.json parses"

echo "RESULT $PASS pass, $FAIL fail"
[ "$FAIL" -eq 0 ]
