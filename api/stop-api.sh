#!/bin/bash

# Shatyr API Stop Script for Ubuntu Server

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

# Check if PID file exists
if [ ! -f "$PID_FILE" ]; then
    print_warn "PID file not found: ${PID_FILE}"
    print_info "Application might not be running."
    exit 0
fi

# Read PID
APP_PID=$(cat "$PID_FILE")

# Check if process is running
if ! ps -p "$APP_PID" > /dev/null 2>&1; then
    print_warn "Process with PID $APP_PID is not running."
    rm -f "$PID_FILE"
    exit 0
fi

# Stop the application
print_info "Stopping ${APP_NAME} (PID: $APP_PID)..."

# Try graceful shutdown first
kill "$APP_PID" 2>/dev/null || true

# Wait for process to stop
for i in {1..30}; do
    if ! ps -p "$APP_PID" > /dev/null 2>&1; then
        print_info "Application stopped successfully."
        rm -f "$PID_FILE"
        exit 0
    fi
    sleep 1
done

# If still running, force kill
if ps -p "$APP_PID" > /dev/null 2>&1; then
    print_warn "Application did not stop gracefully. Force killing..."
    kill -9 "$APP_PID" 2>/dev/null || true
    sleep 1
    
    if ! ps -p "$APP_PID" > /dev/null 2>&1; then
        print_info "Application force stopped."
        rm -f "$PID_FILE"
    else
        print_error "Failed to stop application."
        exit 1
    fi
fi
