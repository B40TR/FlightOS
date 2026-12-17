$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$mobileDir = Join-Path $repoRoot "apps\mobile"
$distDir = Join-Path $mobileDir "dist"

$originUrl = git -C $repoRoot remote get-url origin
if ($originUrl -notmatch "B40TR/FlightOS(\.git)?$") {
  throw "Refusing to deploy: origin remote ($originUrl) is not B40TR/FlightOS."
}

Write-Output "Building FlightOS Mobile production bundle..."
Push-Location $mobileDir
npm run build
if ($LASTEXITCODE -ne 0) { throw "Mobile build failed" }
Pop-Location

$tmpDir = Join-Path $env:TEMP ("flightos-gh-pages-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmpDir | Out-Null
try {
  # Clone existing gh-pages branch so we push fast-forward commits without force-pushing
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  git clone --quiet --branch gh-pages --single-branch $originUrl $tmpDir
  if ($LASTEXITCODE -ne 0) { throw "Failed to clone gh-pages branch" }
  Push-Location $tmpDir
  Get-ChildItem -Force $tmpDir | Where-Object { $_.Name -ne ".git" } | Remove-Item -Recurse -Force
  Copy-Item -Recurse -Force (Join-Path $distDir "*") $tmpDir
  New-Item -ItemType File -Path (Join-Path $tmpDir ".nojekyll") -Force | Out-Null

  git add -A
  $status = git status --porcelain
  if ($status) {
    git commit --quiet -m "Deploy FlightOS Mobile to GitHub Pages"
    git push --quiet origin gh-pages
    if ($LASTEXITCODE -ne 0) { throw "Failed to push gh-pages branch" }
    Write-Output "Successfully pushed fast-forward update to gh-pages branch."
  } else {
    Write-Output "No changes to deploy."
  }
  Pop-Location
  $ErrorActionPreference = $prevPref
} finally {
  Remove-Item -Recurse -Force $tmpDir -ErrorAction SilentlyContinue
}
