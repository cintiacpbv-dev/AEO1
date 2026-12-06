#!/bin/bash
# usage: fetch.sh <regex>   -- checkout files in the Quaternius mirror whose path matches regex
cd "/root/assets_src/FreeAssetsByKenneyNLandQuaternius" || exit 1
git ls-tree -r --name-only HEAD | grep -E "$1" > /tmp/fetchlist.txt
echo "fetching $(wc -l < /tmp/fetchlist.txt) files"
timeout 280 git --literal-pathspecs checkout HEAD --pathspec-from-file=/tmp/fetchlist.txt 2>&1 | tail -2
