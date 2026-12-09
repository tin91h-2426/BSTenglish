#!/bin/sh
# Đổi số phiên bản BSTchinese trước mỗi lần phát hành: app trên điện thoại thấy version.json khác APPV sẽ tự tải bản mới.
cd "$(dirname "$0")" && v=$(date -u +%Y%m%d.%H%M%S)
sed -i "s/const APPV='[^']*'/const APPV='$v'/" index.html && printf '{"v":"%s"}\n' "$v" > version.json && echo "$v"
