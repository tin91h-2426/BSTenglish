#!/bin/sh
# Đặt số phiên bản BSTchinese trước mỗi lần phát hành, ví dụ: ./bump.sh v1.2
# App trên điện thoại thấy version.json khác APPV sẽ tự tải bản mới. Số này cũng hiện ở cuối màn Cài đặt.
[ -n "$1" ] || { echo "Cách dùng: ./bump.sh v1.2"; exit 1; }
cd "$(dirname "$0")" && sed -i "s/const APPV='[^']*'/const APPV='$1'/" index.html && printf '{"v":"%s"}\n' "$1" > version.json && echo "$1"
