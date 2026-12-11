#!/usr/bin/env bash
# Items 010, 035 and 045 came out too faint on the white background, so they go
# back to the exact files that were live before the redo. Run from the
# repository root by .github/workflows/restore-three-accessories.yml, which is
# triggered by a push to this file.
#
# 72bb833e41fd is the commit just before the rebuild, so it holds those three
# files exactly as they were live. Copies are kept in tools/keep-original so a
# later image build puts them back instead of overwriting them.
set -euo pipefail

KEEP='010 035 045'

git checkout 72bb833e41fd -- \
  images/catalog/accessories/010.webp \
  images/catalog/accessories/035.webp \
  images/catalog/accessories/045.webp

mkdir -p tools/keep-original
for id in $KEEP; do
  cp "images/catalog/accessories/$id.webp" "tools/keep-original/$id.webp"
done

ls -l tools/keep-original
