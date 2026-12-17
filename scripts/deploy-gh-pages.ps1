$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$mobileDir = Join-Path $repoRoot "apps\mobile"
$distDir = Join-Path $mobileDir "dist"

Write-Output "Building FlightOS Mobile production bundle..."
Push-Location $mobileDir
npm run build
if ($LASTEXITCODE -ne 0) { throw "Mobile build failed" }
Pop-Location

$tmpDir = Join-Path $env:TEMP ("flightos-gh-pages-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmpDir | Out-Null
try {
  Copy-Item -Recurse -Force (Join-Path $distDir "*") $tmpDir
  # Prevent Jekyll from ignoring dotfiles or transforming assets
  New-Item -ItemType File -Path (Join-Path $tmpDir ".nojekyll") -Force | Out-Null

  Push-Location $tmpDir
  git init -b gh-pages | Out-Null
  git add -A
  git commit -m "Deploy FlightOS Mobile to GitHub Pages" | Out-Null
  $originUrl = git -C $repoRoot remote get-url origin
  git remote add origin $originUrl
  git push -f origin gh-pages
  if ($LASTEXITCODE -ne 0) { throw "Failed to push gh-pages branch" }
  Pop-Location
  Write-Output "Successfully pushed dist/ to gh-pages branch."
} finally {
  Remove-Item -Recurse -Force $tmpDir -ErrorAction SilentlyContinue
}
