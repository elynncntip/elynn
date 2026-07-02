#!/usr/bin/env sh
set -eu

say() { printf '%s\n' "[NATIVE-SETUP] $*"; }

if command -v apt-get >/dev/null 2>&1; then
  say "Installing Debian/Ubuntu build dependencies..."
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends build-essential ca-certificates curl pkg-config
elif command -v apk >/dev/null 2>&1; then
  say "Installing Alpine build dependencies..."
  apk add --no-cache build-base ca-certificates curl pkgconfig
elif command -v dnf >/dev/null 2>&1; then
  say "Installing Fedora/RHEL build dependencies..."
  dnf install -y gcc gcc-c++ make ca-certificates curl pkgconf-pkg-config
elif command -v yum >/dev/null 2>&1; then
  say "Installing CentOS/RHEL build dependencies..."
  yum install -y gcc gcc-c++ make ca-certificates curl pkgconfig
else
  say "Package manager tidak dikenali. Pastikan C compiler/linker, curl, dan CA certificates tersedia."
fi

node scripts/ensure-native.js --force --required
