$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$environmentNames = @('DATABASE_URL','POSTGRES_PASSWORD','NEXT_TELEMETRY_DISABLED','STATEMENT_HTTP_TEST','COMMUNICATION_HTTP_TEST')
$previousEnvironment = @{}
foreach ($name in $environmentNames) {
  $previousEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
$containerName = 'bdj-release-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$containerCreated = $false
$startedAt = [DateTime]::UtcNow

function Assert-Success([string]$step) {
  if ($LASTEXITCODE -ne 0) { throw "$step falhou com código $LASTEXITCODE." }
}

function Get-DatabaseFingerprint([string]$databaseName) {
  $query = @'
SELECT format(
  'SELECT %L, count(*), md5(coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text)::text, %L)) FROM %I.%I t;',
  table_name, '[]', table_schema, table_name)
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
ORDER BY table_name;
\gexec
'@
  $rows = $query | docker exec -i $containerName psql -X -q -t -A -v ON_ERROR_STOP=1 -U postgres -d $databaseName
  Assert-Success 'Fingerprint das tabelas'
  return ($rows -join "`n")
}

try {
  $env:NEXT_TELEMETRY_DISABLED = '1'
  node node_modules/eslint/bin/eslint.js . --max-warnings 0
  Assert-Success 'Lint'
  node node_modules/next/dist/bin/next build
  Assert-Success 'Build e TypeScript'

  $env:POSTGRES_PASSWORD = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
  docker run --rm -d --name $containerName --publish 127.0.0.1::5432 --env POSTGRES_PASSWORD postgres:17 | Out-Null
  Assert-Success 'Criação do PostgreSQL descartável'
  $containerCreated = $true
  $port = (docker port $containerName 5432/tcp).Split(':')[-1]
  Assert-Success 'Consulta da porta local'
  $ready = $false
  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    docker exec $containerName pg_isready -h 127.0.0.1 -U postgres | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready = $true; break }
    Start-Sleep -Milliseconds 250
  }
  if (-not $ready) { throw 'PostgreSQL descartável indisponível.' }

  $env:STATEMENT_HTTP_TEST = '1'
  $env:COMMUNICATION_HTTP_TEST = '1'
  $suites = @('identity','registry','matches','attendance','finance','monthly','statements','communication')
  foreach ($suite in $suites) {
    $databaseName = 'bar_juninho_' + $suite + '_test'
    docker exec $containerName createdb -U postgres $databaseName
    Assert-Success 'Criação do banco de teste'
    $env:DATABASE_URL = "postgresql://postgres:$($env:POSTGRES_PASSWORD)@127.0.0.1:$port/$databaseName"
    node --conditions=react-server --import=tsx --test "tests/$suite.integration.test.ts"
    Assert-Success "Teste $suite"
  }

  $sourceDatabase = 'bar_juninho_release_source'
  $restoredDatabase = 'bar_juninho_release_restored'
  docker exec $containerName createdb -U postgres $sourceDatabase
  Assert-Success 'Criação da base de ensaio'
  $migrations = @(Get-ChildItem -LiteralPath db/migrations -Filter '*.sql' | Sort-Object Name)
  foreach ($migration in $migrations) {
    Get-Content -Raw -Encoding utf8 -LiteralPath $migration.FullName |
      docker exec -i $containerName psql -X -q -v ON_ERROR_STOP=1 -U postgres -d $sourceDatabase
    Assert-Success "Migration $($migration.Name)"
  }
  $fixture = @'
INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt")
VALUES ('FAKE-restore-actor','FAKE Restauração','fake-restore@example.test',false,now(),now());
INSERT INTO finance_account (id,name,kind)
VALUES ('00000000-0000-0000-0000-000000000001','FAKE Caixa','cash');
INSERT INTO finance_category (id,name,kind)
VALUES ('00000000-0000-0000-0000-000000000002','FAKE Receita','receivable');
INSERT INTO finance_title (id,category_id,kind,counterparty,description,amount_cents,issued_on,due_on,created_by)
VALUES ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002',
  'receivable','FAKE Devedor','FAKE Teste de restauração',1003,'2024-02-01','2024-02-29','FAKE-restore-actor');
INSERT INTO finance_operation (id,actor_id,kind,payload)
VALUES ('00000000-0000-0000-0000-000000000004','FAKE-restore-actor','settle','{"fixture":true}');
INSERT INTO finance_settlement (id,title_id,account_id,amount_cents,paid_on,method)
VALUES ('00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000001',403,'2024-02-29','FAKE Manual');
INSERT INTO finance_entry (operation_id,account_id,amount_cents,occurred_on)
VALUES ('00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001',403,'2024-02-29');
'@
  $fixture | docker exec -i $containerName psql -X -q -v ON_ERROR_STOP=1 -U postgres -d $sourceDatabase
  Assert-Success 'Dados fictícios de restauração'
  $before = Get-DatabaseFingerprint $sourceDatabase
  $restoreStarted = [DateTime]::UtcNow
  docker exec $containerName pg_dump -U postgres -d $sourceDatabase -Fc -f /tmp/bdj-release.dump
  Assert-Success 'Backup de teste'
  docker exec $containerName createdb -U postgres $restoredDatabase
  Assert-Success 'Banco de restauração'
  docker exec $containerName pg_restore -U postgres -d $restoredDatabase --exit-on-error /tmp/bdj-release.dump
  Assert-Success 'Restauração de teste'
  $after = Get-DatabaseFingerprint $restoredDatabase
  if ($before -cne $after) { throw 'O conteúdo restaurado diverge da origem.' }
  $balance = docker exec $containerName psql -X -q -t -A -U postgres -d $restoredDatabase -c 'SELECT sum(amount_cents) FROM finance_entry'
  Assert-Success 'Saldo restaurado'
  if ($balance.Trim() -ne '403') { throw 'Saldo restaurado inconsistente.' }
  $guard = docker exec $containerName psql -X -q -t -A -U postgres -d $restoredDatabase -c "SELECT count(*) FROM pg_trigger WHERE tgname = 'immutable_entry' AND NOT tgisinternal"
  Assert-Success 'Proteção restaurada'
  if ($guard.Trim() -ne '1') { throw 'Proteção financeira ausente na restauração.' }
  $restoreSeconds = [Math]::Round(([DateTime]::UtcNow - $restoreStarted).TotalSeconds, 2)
  $result = [ordered]@{
    commit = (git rev-parse --short HEAD)
    suites = $suites
    migrations = $migrations.Count
    restore = 'Conteúdo e saldo idênticos, trigger financeira preservada'
    restoreSeconds = $restoreSeconds
    totalSeconds = [Math]::Round(([DateTime]::UtcNow - $startedAt).TotalSeconds, 2)
    completedAtUtc = [DateTime]::UtcNow.ToString('o')
  }
  $result | ConvertTo-Json | Set-Content -LiteralPath .next/release-check.json -Encoding utf8
  $result | ConvertTo-Json
} finally {
  if ($containerCreated) { docker stop $containerName | Out-Null }
  foreach ($name in $environmentNames) {
    [Environment]::SetEnvironmentVariable($name, $previousEnvironment[$name], 'Process')
  }
}
