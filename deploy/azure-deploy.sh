#!/usr/bin/env bash
set -euo pipefail

# FinRisk Advisor — Full Azure Deployment Script (Azure for Students)
# Deploys:
#   1. MongoDB 7 + FinRisk FastAPI Backend -> Azure Container Apps
#   2. Modular FinRisk Vite React Frontend -> Azure Static Web Apps

RESOURCE_GROUP="${RESOURCE_GROUP:-rg-finrisk-advisor}"
LOCATION="${LOCATION:-westeurope}"
ACR_NAME="${ACR_NAME:-acrfinriskassylbek}"
ACA_ENV="${ACA_ENV:-env-finrisk-advisor}"
MONGO_APP="${MONGO_APP:-finrisk-mongo}"
API_APP="${API_APP:-finrisk-api}"
SWA_NAME="${SWA_NAME:-swa-finrisk-advisor}"
BACKEND_DIR="${BACKEND_DIR:-/Users/asylbekduldiev/Developer/finrisk_recommendation_platform/backend}"
FRONTEND_DIR="${FRONTEND_DIR:-/Users/asylbekduldiev/Uny/adv-frontend/assignment-1}"

echo "==> Checking Azure login..."
az account show >/dev/null

echo "==> Creating Resource Group: $RESOURCE_GROUP ($LOCATION)..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" -o none

echo "==> Creating Azure Container Registry: $ACR_NAME..."
az acr create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ACR_NAME" \
  --sku Basic \
  --admin-enabled true \
  -o none

echo "==> Building FinRisk FastAPI Docker image in Azure (no local Docker required)..."
az acr build \
  --registry "$ACR_NAME" \
  --image "finrisk-api:v2" \
  "$BACKEND_DIR"

echo "==> Creating Azure Container Apps environment: $ACA_ENV..."
az containerapp env create \
  --name "$ACA_ENV" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  -o none

echo "==> Deploying MongoDB 7 internal container..."
az containerapp create \
  --name "$MONGO_APP" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$ACA_ENV" \
  --image "mongo:7.0" \
  --target-port 27017 \
  --ingress internal \
  --transport tcp \
  --cpu 0.5 --memory 1.0Gi \
  --min-replicas 1 --max-replicas 1 \
  -o none

ACR_SERVER="$(az acr show --name "$ACR_NAME" --query loginServer -o tsv)"
ACR_USER="$(az acr credential show --name "$ACR_NAME" --query username -o tsv)"
ACR_PASS="$(az acr credential show --name "$ACR_NAME" --query 'passwords[0].value' -o tsv)"

echo "==> Deploying FinRisk FastAPI backend container..."
az containerapp create \
  --name "$API_APP" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$ACA_ENV" \
  --image "$ACR_SERVER/finrisk-api:v2" \
  --registry-server "$ACR_SERVER" \
  --registry-username "$ACR_USER" \
  --registry-password "$ACR_PASS" \
  --target-port 8000 \
  --ingress external \
  --cpu 0.5 --memory 1.0Gi \
  --min-replicas 1 --max-replicas 2 \
  --env-vars "MONGO_URI=mongodb://$MONGO_APP:27017" "MONGO_DB_NAME=finrisk_advisor" \
  -o none

API_FQDN="$(az containerapp show --name "$API_APP" --resource-group "$RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv)"
API_URL="https://${API_FQDN}/api/v1"
echo "==> FastAPI Backend live at: https://${API_FQDN} (Swagger: https://${API_FQDN}/docs)"

echo "==> Building Vite frontend pointing to $API_URL..."
cd "$FRONTEND_DIR"
VITE_API_BASE_URL="$API_URL" npm run build

echo "==> Creating Azure Static Web App ($SWA_NAME)..."
az staticwebapp create \
  --name "$SWA_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --sku Free \
  -o none

SWA_TOKEN="$(az staticwebapp secrets list --name "$SWA_NAME" --resource-group "$RESOURCE_GROUP" --query properties.apiKey -o tsv)"
SWA_HOST="$(az staticwebapp show --name "$SWA_NAME" --resource-group "$RESOURCE_GROUP" --query defaultHostname -o tsv)"

echo "==> Deploying dist/ to Azure Static Web Apps..."
npx --yes @azure/static-web-apps-cli deploy ./dist \
  --deployment-token "$SWA_TOKEN" \
  --env production

echo ""
echo "=========================================================="
echo "FinRisk Advisor Deployment Complete!"
echo "Frontend (Vite SPA): https://${SWA_HOST}"
echo "Backend  (FastAPI) : https://${API_FQDN}"
echo "Swagger  (OpenAPI) : https://${API_FQDN}/docs"
echo "=========================================================="
