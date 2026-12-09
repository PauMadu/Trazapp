#!/usr/bin/env bash
# =============================================================================
#  Pila local de Supabase para las pruebas de seguridad (sin tocar producción):
#  Postgres de Supabase + GoTrue (login) + Storage + PostgREST, con TODAS las
#  migraciones y el seed. Luego:  node --test supabase/tests/security.test.mjs
#  Requiere Docker. Para borrarlo todo:  bash supabase/tests/run-local-stack.sh down
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")/../.."

JWT=super-secret-jwt-token-with-at-least-32-characters-long   # solo local
PG="postgres://postgres:postgres@localhost:54322/postgres"
NAMES="sbrest sbstorage sbauth sbdb"

docker rm -f $NAMES >/dev/null 2>&1 || true
[ "${1:-}" = down ] && { docker network rm sbnet >/dev/null 2>&1 || true; exit 0; }
docker network create sbnet >/dev/null 2>&1 || true

# Claves anon / service_role firmadas con el secreto local
node -e "
const c=require('crypto'),s='$JWT',b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const t=r=>{const h=b({alg:'HS256',typ:'JWT'}),p=b({role:r,iss:'supabase',iat:1700000000,exp:2000000000});return h+'.'+p+'.'+c.createHmac('sha256',s).update(h+'.'+p).digest('base64url')};
require('fs').writeFileSync('supabase/tests/.keys.env','ANON='+t('anon')+'\nSERVICE='+t('service_role')+'\n');"
source supabase/tests/.keys.env

docker run -d --name sbdb --network sbnet -p 54322:5432 -e POSTGRES_PASSWORD=postgres supabase/postgres:15.8.1.085 >/dev/null
until docker exec sbdb pg_isready -U postgres -h localhost >/dev/null 2>&1; do sleep 1; done; sleep 5
PGPASSWORD=postgres psql -h localhost -p 54322 -U supabase_admin -d postgres -qc \
  "alter role supabase_auth_admin login password 'postgres'; alter role supabase_storage_admin login password 'postgres'; alter role authenticator login password 'postgres';"

docker run -d --name sbauth --network sbnet -p 9999:9999 \
  -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://localhost:9999 \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:postgres@sbdb:5432/postgres" \
  -e GOTRUE_SITE_URL=http://localhost:4173 -e GOTRUE_JWT_SECRET=$JWT -e GOTRUE_JWT_EXP=3600 -e GOTRUE_JWT_AUD=authenticated \
  -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true \
  -e GOTRUE_DISABLE_SIGNUP="${DISABLE_SIGNUP:-false}" supabase/gotrue:v2.177.0 >/dev/null
docker run -d --name sbstorage --network sbnet -p 5000:5000 \
  -e ANON_KEY=$ANON -e SERVICE_KEY=$SERVICE -e AUTH_JWT_SECRET=$JWT -e PGRST_JWT_SECRET=$JWT -e POSTGREST_URL=http://sbrest:3000 \
  -e DATABASE_URL="postgres://supabase_storage_admin:postgres@sbdb:5432/postgres" -e FILE_SIZE_LIMIT=52428800 \
  -e STORAGE_BACKEND=file -e FILE_STORAGE_BACKEND_PATH=/var/lib/storage -e TENANT_ID=stub -e REGION=stub \
  -e GLOBAL_S3_BUCKET=stub -e DB_INSTALL_ROLES=false supabase/storage-api:v1.25.7 >/dev/null

# Esperar a que Auth y Storage hayan creado sus tablas antes de las migraciones
until curl -sf localhost:9999/health >/dev/null; do sleep 1; done
until curl -sf localhost:5000/status >/dev/null; do sleep 1; done

for f in supabase/migrations/*.sql supabase/seed.sql; do
  echo "· $f"; out=$(psql "$PG" -v ON_ERROR_STOP=1 -q -f "$f" 2>&1) || { echo "$out"; exit 1; }  # una migración rota para el script
done

docker run -d --name sbrest --network sbnet -p 3000:3000 \
  -e PGRST_DB_URI="postgres://authenticator:postgres@sbdb:5432/postgres" -e PGRST_DB_SCHEMAS=public,graphql_public \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$JWT postgrest/postgrest:v12.2.12 >/dev/null
until curl -sf -o /dev/null localhost:3000/; do sleep 1; done  # -f: espera a que deje de dar 503 (caché del esquema)
echo "Pila lista: Auth :9999 · REST :3000 · Storage :5000 · Postgres :54322"
