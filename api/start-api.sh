#!/bin/bash

# Shatyr API Startup Script for Ubuntu Server
# This script starts the Java Spring Boot application with prod profile

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="shatyr-api"
APP_DIR="/opt/shatyr"
JAR_FILE="api-1.0.0.jar"
LOG_DIR="${APP_DIR}/logs"
PID_FILE="${APP_DIR}/${APP_NAME}.pid"
LOG_FILE="${LOG_DIR}/${APP_NAME}.log"
JAVA_OPTS="-Xms512m -Xmx1024m -XX:+UseG1GC"
SPRING_PROFILE="prod"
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

# Check if running as root (optional, can be removed if not needed)
if [ "$EUID" -eq 0 ]; then 
    print_warn "Running as root. Consider using a non-root user for security."
fi

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
JAR_PATH="${SCRIPT_DIR}/target/${JAR_FILE}"

# If JAR not found in script directory, try current directory
if [ ! -f "$JAR_PATH" ]; then
    JAR_PATH="${SCRIPT_DIR}/${JAR_FILE}"
fi

# If still not found, try to find it
if [ ! -f "$JAR_PATH" ]; then
    JAR_PATH=$(find "${SCRIPT_DIR}" -name "${JAR_FILE}" -type f 2>/dev/null | head -n 1)
fi

# Check if JAR file exists
if [ ! -f "$JAR_PATH" ]; then
    print_error "JAR file not found: ${JAR_FILE}"
    print_info "Please build the project first: mvn clean package"
    exit 1
fi

print_info "Found JAR file: ${JAR_PATH}"

# Create necessary directories
print_info "Creating necessary directories..."
mkdir -p "${APP_DIR}"
mkdir -p "${LOG_DIR}"

# Check if Java is installed
if ! command -v java &> /dev/null; then
    print_error "Java is not installed. Please install Java 17 or higher."
    print_info "Install with: sudo apt update && sudo apt install openjdk-17-jdk"
    exit 1
fi

# Check Java version (should be 17 or higher)
JAVA_VERSION=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}' | cut -d'.' -f1)
if [ "$JAVA_VERSION" -lt 17 ]; then
    print_error "Java version $JAVA_VERSION is too old. Java 17 or higher is required."
    exit 1
fi

print_info "Java version: $(java -version 2>&1 | head -n 1)"

# Check if application is already running
if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE")
    if ps -p "$OLD_PID" > /dev/null 2>&1; then
        print_warn "Application is already running with PID: $OLD_PID"
        print_info "To stop it, run: kill $OLD_PID"
        exit 1
    else
        print_warn "Stale PID file found. Removing it."
        rm -f "$PID_FILE"
    fi
fi

# Set environment variables
export SPRING_PROFILES_ACTIVE="${SPRING_PROFILE}"
export SERVER_PORT="${SERVER_PORT}"

# Start the application
print_info "Starting ${APP_NAME} with profile: ${SPRING_PROFILE}"
print_info "Server port: ${SERVER_PORT}"
print_info "Log file: ${LOG_FILE}"

# Run the application in background
nohup java ${JAVA_OPTS} \
    -jar "${JAR_PATH}" \
    --spring.profiles.active="${SPRING_PROFILE}" \
    --server.port="${SERVER_PORT}" \
    > "${LOG_FILE}" 2>&1 &

# Save PID
APP_PID=$!
echo $APP_PID > "$PID_FILE"

# Wait a moment to check if process started successfully
sleep 2

if ps -p "$APP_PID" > /dev/null 2>&1; then
    print_info "Application started successfully!"
    print_info "PID: $APP_PID"
    print_info "Logs: ${LOG_FILE}"
    print_info "To view logs: tail -f ${LOG_FILE}"
    print_info "To stop: kill $APP_PID or use stop-api.sh"
else
    print_error "Application failed to start. Check logs: ${LOG_FILE}"
    rm -f "$PID_FILE"
    exit 1
fi
