#!/usr/bin/env bash
set -euo pipefail

# One-command AWS EC2 (Ubuntu 22.04 / 24.04) deployment for PasheAchi
# Usage:
#   chmod +x deploy/aws/deploy-ec2.sh
#   ./deploy/aws/deploy-ec2.sh                    # Uses EC2 public IP over HTTP (:80)
#   ./deploy/aws/deploy-ec2.sh pasheachi.org      # Uses your domain with automatic HTTPS

DOMAIN="${1:-}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"

echo "==> [1/4] Ensuring 2 GB swap (prevents OOM on t2.micro / t3.micro 1 GB Free Tier)..."
if [ "$(swapon --show | wc -l)" -eq 0 ] && [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> [2/4] Installing Docker & Compose plugin if missing..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER" || true
fi

DOCKER_CMD="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER_CMD="sudo docker"
fi

echo "==> [3/4] Generating .env.aws if not present..."
if [ ! -f .env.aws ]; then
  if [ -n "$DOMAIN" ]; then
    SITE_ADDR="$DOMAIN"
    BASE_URL="https://${DOMAIN}"
  else
    PUBLIC_IP="$(curl -s --max-time 3 http://169.254.169.254/latest/meta-data/public-ipv4 || curl -s --max-time 3 https://checkip.amazonaws.com || echo 'localhost')"
    SITE_ADDR=":80"
    BASE_URL="http://${PUBLIC_IP}"
  fi

  PG_PASS="$(openssl rand -hex 16)"
  JWT_SEC="$(openssl rand -hex 32)"
  URL_SEC="$(openssl rand -hex 32)"

  cat > .env.aws <<EOF
SITE_ADDRESS=${SITE_ADDR}
PUBLIC_BASE_URL=${BASE_URL}
API_BASE_URL=${BASE_URL}
CREDENTIAL_VERIFY_BASE_URL=${BASE_URL}/verify
CORS_ORIGINS=
APP_ENV=production
POSTGRES_DB=pasheachi
POSTGRES_USER=pasheachi
POSTGRES_PASSWORD=${PG_PASS}
JWT_SECRET=${JWT_SEC}
SIGNED_URL_SECRET=${URL_SEC}
ISSUER_KEY_ID=pasheachi-key-2026-01
ISSUER_PRIVATE_KEY_PEM=
STORAGE_BACKEND=local
AWS_S3_BUCKET=
AWS_REGION=ap-southeast-1
AI_PROVIDER=local-rubric
AI_API_KEY=
EOF
  chmod 600 .env.aws
  echo "    Created .env.aws with PUBLIC_BASE_URL=${BASE_URL}"
fi

echo "==> [4/4] Building and starting PasheAchi stack (Postgres + FastAPI + Next.js + Caddy)..."
$DOCKER_CMD compose -f docker-compose.aws.yml --env-file .env.aws up -d --build

echo ""
echo "PasheAchi is starting! Check status with:"
echo "  $DOCKER_CMD compose -f docker-compose.aws.yml ps"
echo "  $DOCKER_CMD compose -f docker-compose.aws.yml logs -f"
