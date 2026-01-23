#!/bin/bash

# Shatyr API Status Script for Ubuntu Server

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="shatyr-api"
APP_DIR="/opt/shatyr"
PID_FILE="${APP_DIR}/${APP_NAME}.pid"
LOG_FILE="${APP_DIR}/logs/${APP_NAME}.log"
SERVER_PORT="8091"

# Function to print colored messages
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

echo "=== ${APP_NAME} Status ==="
echo ""

# Check if PID file exists
if [ ! -f "$PID_FILE" ]; then
    print_warn "Application is not running (PID file not found)."
    exit 0
fi

# Read PID
APP_PID=$(cat "$PID_FILE")

# Check if process is running
if ps -p "$APP_PID" > /dev/null 2>&1; then
    print_info "Application is running"
    echo "  PID: $APP_PID"
    
    # Get process info
    PROCESS_INFO=$(ps -p "$APP_PID" -o pid,user,etime,cmd --no-headers)
    echo "  Process: $PROCESS_INFO"
    
    # Check if port is listening
    if command -v netstat &> /dev/null; then
        PORT_CHECK=$(netstat -tlnp 2>/dev/null | grep ":$SERVER_PORT " || true)
        if [ -n "$PORT_CHECK" ]; then
            print_info "Port 8091 is listening"
        else
            print_warn "Port 8091 is not listening"
        fi
    fi
    
    # Show last log entries
    if [ -f "$LOG_FILE" ]; then
        echo ""
        echo "Last 5 log entries:"
        tail -n 5 "$LOG_FILE" | sed 's/^/  /'
    fi
else
    print_warn "Application is not running (stale PID file)."
    rm -f "$PID_FILE"
fi
