#!/bin/bash

# ==========================================
# UTSPRINGATELIER.SE - FLY.IO DEPLOYMENT SCRIPT
# ==========================================

set -e

echo "✈️  Fly.io Deployment for Utspring Atelier backend"
echo "============================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_info() {
    echo -e "ℹ $1"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Check if flyctl is installed
if ! command -v flyctl &> /dev/null; then
    print_warning "Fly.io CLI not found. Installing..."
    curl -L https://fly.io/install.sh | sh
    print_success "Fly.io CLI installed"
    print_info "Please restart your terminal and run this script again"
    exit 0
fi

# Check if logged in
print_info "Checking Fly.io authentication..."
if ! flyctl auth whoami &> /dev/null; then
    print_warning "Not logged in to Fly.io"
    flyctl auth login
fi

print_success "Authenticated with Fly.io"

# Check if app exists
if ! flyctl apps list | grep -q "utspring-atelier-api"; then
    print_info "Creating new Fly.io app..."
    flyctl apps create utspring-atelier-api --org personal
    print_success "App created: utspring-atelier-api"
else
    print_info "App already exists: utspring-atelier-api"
fi

# Set secrets
print_warning "⚙️  SECRETS CONFIGURATION"
echo ""
echo "You need to set the following secrets:"
echo ""
read -p "Enter your Stripe Secret Key: " STRIPE_KEY
read -p "Enter your Frontend URL (e.g., https://utspringatelier.se): " FRONTEND_URL
read -s -p "Enter your Firebase Service Account JSON: " FIREBASE_JSON
echo ""
read -p "Enter your Email User (Gmail): " EMAIL_USER
read -sp "Enter your Email Password (App Password): " EMAIL_PASS
echo ""

print_info "Setting secrets..."
flyctl secrets set \
  STRIPE_SECRET_KEY="$STRIPE_KEY" \
  FRONTEND_URL="$FRONTEND_URL" \
  FIREBASE_SERVICE_ACCOUNT="$FIREBASE_JSON" \
  EMAIL_USER="$EMAIL_USER" \
  EMAIL_PASS="$EMAIL_PASS" \
  NODE_ENV="production" \
  -a utspring-atelier-api

print_success "Secrets configured"

# Deploy
print_info "Deploying to Fly.io..."
flyctl deploy -a utspring-atelier-api

print_success "🎉 Deployment complete!"
echo ""
print_info "Your API is now live at:"
flyctl info -a utspring-atelier-api | grep "Hostname"
echo ""
print_warning "Next steps:"
echo "  1. Update your frontend VITE_API_URL to point to your Fly.io URL"
echo "  2. Test the health endpoint: https://utspring-atelier-api.fly.dev/api/health"
echo "  3. Deploy your frontend to Firebase Hosting"
echo ""
print_info "To view logs: flyctl logs -a utspring-atelier-api"
print_info "To check status: flyctl status -a utspring-atelier-api"
