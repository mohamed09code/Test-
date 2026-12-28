# Usage: .\setup.ps1 [--refs]
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node 22+ from https://nodejs.org' }
if ([int](node -p "process.versions.node.split('.')[0]") -lt 22) { throw 'Node 22+ required' }
npm install; if ($LASTEXITCODE) { throw 'npm install failed' }
npm run check; if ($LASTEXITCODE) { throw 'verification failed' }
npm run build; if ($LASTEXITCODE) { throw 'build failed' }
if ($args -contains '--refs') {
  New-Item -ItemType Directory -Force refs | Out-Null
  foreach ($r in 'mrdoob/three.js','dimforge/rapier.js','colyseus/colyseus','tyrasd/osmtogeojson') {
    $d = "refs/$($r.Split('/')[1])"
    if (-not (Test-Path $d)) { git clone --depth 1 "https://github.com/$r.git" $d }
  }
}
Write-Host 'OK. Next: npm run map; npm run dev   (online server: npm run server)'
