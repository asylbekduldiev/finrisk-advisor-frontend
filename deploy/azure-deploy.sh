#!/usr/bin/env bash
set -euo pipefail

# FinRisk Advisor — Full Azure Container Apps Deployment (Azure for Students)
# Deploys in an Azure-for-Students allowed region (germanywestcentral):
#   1. MongoDB 7.0 (internal TCP :27017)
#   2. FinRisk FastAPI Backend (external HTTPS :8000)
#   3. Modular FinRisk Vite React Frontend via Nginx (external HTTPS :80)

RESOURCE_GROUP="${RESOURCE_GROUP:-rg-finrisk-advisor}"
LOCATION="${LOCATION:-germanywestcentral}"
ACR_NAME="${ACR_NAME:-acrfinriskassylbek}"
ACA_ENV="${ACA_ENV:-env-finrisk-advisor}"
MONGO_APP="${MONGO_APP:-finrisk-mongo}"
API_APP="${API_APP:-finrisk-api}"
WEB_APP="${WEB_APP:-finrisk-web}"
BACKEND_DIR="${BACKEND_DIR:-/Users/asylbekduldiev/Developer/finrisk_recommendation_platform/backend}"
FRONTEND_DIR="${FRONTEND_DIR:-/Users/asylbekduldiev/Uny/adv-frontend/assignment-1}"

echo "==> Checking Azure login..."
az account show --query "{subscription:name, user:user.name}" -o table

echo "==> Creating Resource Group: $RESOURCE_GROUP ($LOCATION)..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" -o none

echo "==> Creating Azure Container Registry: $ACR_NAME..."
az acr create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ACR_NAME" \
  --location "$LOCATION" \
  --sku Basic \
  --admin-enabled true \
  -o none

echo "==> Building FinRisk FastAPI image in ACR..."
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

echo "==> Deploying MongoDB 7.0 internal TCP container..."
az containerapp create \
  --name "$MONGO_APP" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$ACA_ENV" \
  --image "mongo:7.0" \
  --target-port 27017 \
  --exposed-port 27017 \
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
  --env-vars "MONGO_URI=mongodb://${MONGO_APP}:27017" "MONGO_DB_NAME=finrisk_db" \
  -o none

API_FQDN="$(az containerapp show --name "$API_APP" --resource-group "$RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv)"
API_URL="https://${API_FQDN}/api/v1"
echo "==> FastAPI Backend live at: https://${API_FQDN}"

echo "==> Building Vite React frontend image in ACR pointing to $API_URL..."
az acr build \
  --registry "$ACR_NAME" \
  --image "finrisk-web:v2" \
  --build-arg "VITE_API_BASE_URL=${API_URL}" \
  "$FRONTEND_DIR"

echo "==> Deploying FinRisk Vite React SPA container..."
az containerapp create \
  --name "$WEB_APP" \
  --resource-group "$RESOURCE_GROUP" \
  --environment "$ACA_ENV" \
  --image "$ACR_SERVER/finrisk-web:v2" \
  --registry-server "$ACR_SERVER" \
  --registry-username "$ACR_USER" \
  --registry-password "$ACR_PASS" \
  --target-port 80 \
  --ingress external \
  --cpu 0.25 --memory 0.5Gi \
  --min-replicas 1 --max-replicas 2 \
  -o none

WEB_FQDN="$(az containerapp show --name "$WEB_APP" --resource-group "$RESOURCE_GROUP" --query properties.configuration.ingress.fqdn -o tsv)"

echo ""
echo "=========================================================="
echo "FinRisk Advisor Azure Deployment Complete!"
echo "Frontend (Vite SPA): https://${WEB_FQDN}"
echo "Backend  (FastAPI) : https://${API_FQDN}"
echo "Swagger  (OpenAPI) : https://${API_FQDN}/docs"
echo "=========================================================="
