# FunBees English LMS — cPanel Staging Deployment Package Generator
# Creates a clean release zip containing only the necessary production artifacts for cPanel Phusion Passenger.

$ErrorActionPreference = "Stop"

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "  CREATING CPANEL STAGING DEPLOYMENT BUNDLE" -ForegroundColor Cyan
Write-Host "======================================================="

$distDir = "deploy_staging"
$zipFile = "funbees-lms-cpanel-staging.zip"

if (Test-Path $distDir) {
    Remove-Item -Recurse -Force $distDir
}
if (Test-Path $zipFile) {
    Remove-Item -Force $zipFile
}

New-Item -ItemType Directory -Path $distDir | Out-Null
New-Item -ItemType Directory -Path "$distDir/tmp" | Out-Null # Passenger tmp directory for restart.txt

Write-Host "1. Copying compiled Next.js build (.next)..." -ForegroundColor Yellow
Copy-Item -Recurse -Path ".next" -Destination "$distDir/.next"

Write-Host "2. Copying public assets..." -ForegroundColor Yellow
if (Test-Path "public") {
    Copy-Item -Recurse -Path "public" -Destination "$distDir/public"
} else {
    New-Item -ItemType Directory -Path "$distDir/public" | Out-Null
}

Write-Host "3. Copying Phusion Passenger server runner & configuration..." -ForegroundColor Yellow
Copy-Item "server.js" -Destination "$distDir/server.js"
Copy-Item "package.json" -Destination "$distDir/package.json"
Copy-Item "package-lock.json" -Destination "$distDir/package-lock.json"
Copy-Item ".env.example" -Destination "$distDir/.env.example"

Write-Host "4. Copying Prisma schema for database migration..." -ForegroundColor Yellow
Copy-Item -Recurse -Path "prisma" -Destination "$distDir/prisma"

Write-Host "5. Creating restart.txt trigger..." -ForegroundColor Yellow
New-Item -ItemType File -Path "$distDir/tmp/restart.txt" -Force | Out-Null

Write-Host "6. Archiving staging bundle into $zipFile..." -ForegroundColor Yellow
Compress-Archive -Path "$distDir/*" -DestinationPath $zipFile -Force

Remove-Item -Recurse -Force $distDir

$fileSize = (Get-Item $zipFile).Length / 1MB
Write-Host ""
Write-Host "=======================================================" -ForegroundColor Green
Write-Host "  CPANEL STAGING BUNDLE READY: $zipFile ($([math]::Round($fileSize, 2)) MB)" -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green
