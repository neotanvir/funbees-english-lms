# FunBees English LMS — cPanel Staging Deployment Package Generator
# Creates a clean release zip containing only the necessary production artifacts for cPanel Phusion Passenger.
#
# NOTE: entries are written with POSIX forward-slash separators via System.IO.Compression.
# Windows PowerShell 5.1's Compress-Archive writes backslash separators, which Linux
# unzip treats as literal characters in a flat filename, so the extracted tree is unusable.

$ErrorActionPreference = "Stop"

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "  CREATING CPANEL STAGING DEPLOYMENT BUNDLE" -ForegroundColor Cyan
Write-Host "======================================================="

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

$zipFile = Join-Path $projectRoot "funbees-lms-cpanel-staging.zip"

if (Test-Path $zipFile) {
    Remove-Item -Force $zipFile
}

if (-not (Test-Path ".next")) {
    throw "No .next build found. Run 'npm run build' before packaging."
}

# A `next dev` run overwrites .next with a development build that omits BUILD_ID
# and required-server-files.json. It looks like a build and packages cleanly, but
# Passenger cannot serve it, so reject it here rather than at deploy time.
foreach ($marker in @(".next/BUILD_ID", ".next/required-server-files.json")) {
    if (-not (Test-Path $marker)) {
        throw "$marker missing - .next holds a development build. Run 'npm run build' before packaging."
    }
}

# A dev server writes into the same .next as the production build WITHOUT removing
# the production markers above, so the markers alone do not prove the tree is clean.
# Dev emits unhashed bundles (static/chunks/main.js, server/vendor-chunks/); a
# production build emits hashed names only. Their presence means `next dev` has
# touched this tree, so stop the dev server and rebuild.
foreach ($devArtifact in @(".next/static/chunks/main.js", ".next/server/vendor-chunks")) {
    if (Test-Path $devArtifact) {
        throw "$devArtifact exists - a dev server has written into .next. Stop 'next dev', delete .next, run 'npm run build', then package."
    }
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

# Build the file list: production artifacts only, no source, no secrets, no caches.
$filesToPack = New-Object System.Collections.Generic.List[object]

function Add-PackFile {
    param(
        [Parameter(Mandatory = $true)][string]$SourcePath,
        [Parameter(Mandatory = $true)][string]$EntryName
    )
    $filesToPack.Add([pscustomobject]@{
        Source = $SourcePath
        Entry  = ($EntryName -replace '\\', '/')
    })
}

function Add-PackTree {
    param(
        [Parameter(Mandatory = $true)][string]$Directory,
        [string[]]$ExcludeRelative = @()
    )
    $base = (Resolve-Path $Directory).Path
    $baseName = Split-Path $base -Leaf

    Get-ChildItem -Path $base -Recurse -File | ForEach-Object {
        $relative = $_.FullName.Substring($base.Length).TrimStart('\', '/') -replace '\\', '/'

        foreach ($excluded in $ExcludeRelative) {
            if ($relative -eq $excluded -or $relative.StartsWith("$excluded/")) {
                return
            }
        }
        Add-PackFile -SourcePath $_.FullName -EntryName "$baseName/$relative"
    }
}

Write-Host "1. Collecting compiled Next.js build (.next, excluding dev caches)..." -ForegroundColor Yellow
# .next/cache holds webpack dev+prod caches (~150 MB) that Passenger never reads.
# .next/trace is build telemetry. Neither belongs in a release artifact.
Add-PackTree -Directory ".next" -ExcludeRelative @("cache", "trace")

Write-Host "2. Generating release metadata & version manifests..." -ForegroundColor Yellow
$gitCommit = ""
$gitCommitShort = ""
$gitBranch = ""
try {
    $gitCommit = (git rev-parse HEAD 2>$null).Trim()
    $gitCommitShort = (git rev-parse --short HEAD 2>$null).Trim()
    $gitBranch = (git rev-parse --abbrev-ref HEAD 2>$null).Trim()
} catch {
    Write-Warning "Could not retrieve git commit details."
}

if (-not $gitCommit) {
    $gitCommit = if ($env:GIT_COMMIT_SHA) { $env:GIT_COMMIT_SHA } else { "unknown" }
    $gitCommitShort = if ($env:GIT_COMMIT_SHORT) { $env:GIT_COMMIT_SHORT } else { "unknown" }
    $gitBranch = if ($env:GIT_BRANCH) { $env:GIT_BRANCH } else { "main" }
}

$buildTimestamp = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

$buildInfoObject = [ordered]@{
    commit         = $gitCommit
    commitShort    = $gitCommitShort
    branch         = $gitBranch
    buildTimestamp = $buildTimestamp
    package        = "funbees-lms-cpanel-staging.zip"
}
$buildInfoJson = $buildInfoObject | ConvertTo-Json -Depth 4

$buildInfoPath = Join-Path $projectRoot "BUILD_INFO.json"
$commitInfoPath = Join-Path $projectRoot ".commit-info"
$versionJsonPath = Join-Path $projectRoot "public/version.json"

[System.IO.File]::WriteAllText($buildInfoPath, $buildInfoJson)
[System.IO.File]::WriteAllText($commitInfoPath, $buildInfoJson)
if (Test-Path "public") {
    [System.IO.File]::WriteAllText($versionJsonPath, $buildInfoJson)
}

Add-PackFile -SourcePath $buildInfoPath  -EntryName "BUILD_INFO.json"
Add-PackFile -SourcePath $commitInfoPath -EntryName ".commit-info"

Write-Host "3. Collecting public assets..." -ForegroundColor Yellow
if (Test-Path "public") {
    Add-PackTree -Directory "public"
}

Write-Host "4. Collecting Passenger server runner & manifests..." -ForegroundColor Yellow
Add-PackFile -SourcePath (Resolve-Path "server.js").Path         -EntryName "server.js"
Add-PackFile -SourcePath (Resolve-Path "package.json").Path      -EntryName "package.json"
Add-PackFile -SourcePath (Resolve-Path "package-lock.json").Path -EntryName "package-lock.json"
Add-PackFile -SourcePath (Resolve-Path ".env.example").Path      -EntryName ".env.example"

Write-Host "5. Collecting Prisma schema for client generation / migration..." -ForegroundColor Yellow
Add-PackTree -Directory "prisma"

Write-Host "6. Writing archive with POSIX paths..." -ForegroundColor Yellow
$archive = $null
$stream = $null
try {
    $stream = [System.IO.File]::Open($zipFile, [System.IO.FileMode]::CreateNew)
    $archive = New-Object System.IO.Compression.ZipArchive($stream, [System.IO.Compression.ZipArchiveMode]::Create)

    foreach ($item in $filesToPack) {
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $archive, $item.Source, $item.Entry,
            [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }

    # Passenger restart trigger: an empty tmp/restart.txt the host can touch.
    $archive.CreateEntry("tmp/restart.txt") | Out-Null
}
finally {
    if ($archive) { $archive.Dispose() }
    if ($stream) { $stream.Dispose() }
}

# Fail loudly rather than shipping an archive Linux cannot extract.
Write-Host "6. Verifying archive uses POSIX separators..." -ForegroundColor Yellow
$verify = [System.IO.Compression.ZipFile]::OpenRead($zipFile)
try {
    $bad = @($verify.Entries | Where-Object { $_.FullName.Contains([char]92) })
    $entryCount = $verify.Entries.Count
}
finally {
    $verify.Dispose()
}

if ($bad.Count -gt 0) {
    Remove-Item -Force $zipFile
    throw "Archive contained $($bad.Count) backslash entries; refusing to ship it."
}

$fileSize = (Get-Item $zipFile).Length / 1MB
Write-Host ""
Write-Host "=======================================================" -ForegroundColor Green
Write-Host "  CPANEL STAGING BUNDLE READY" -ForegroundColor Green
Write-Host "  File:    $(Split-Path $zipFile -Leaf) ($([math]::Round($fileSize, 2)) MB)" -ForegroundColor Green
Write-Host "  Entries: $entryCount (POSIX paths verified)" -ForegroundColor Green
Write-Host "  Commit:  $gitCommitShort ($gitCommit)" -ForegroundColor Green
Write-Host "  Branch:  $gitBranch" -ForegroundColor Green
Write-Host "  Built:   $buildTimestamp" -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green
