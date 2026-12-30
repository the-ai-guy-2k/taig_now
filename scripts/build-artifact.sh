#!/usr/bin/env bash
set -euo pipefail
mkdir -p dist
tar --exclude='.git' --exclude='node_modules' --exclude='dist' --exclude='evidence' -czf dist/taig-now.tar.gz .
ls -lh dist/taig-now.tar.gz
