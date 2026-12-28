$ErrorActionPreference = 'SilentlyContinue'
Get-Process -Name 'Docker Desktop','com.docker.backend','com.docker.build','docker-sandbox','docker','docker-scout' | Stop-Process -Force
Start-Sleep -Seconds 5
wsl.exe --shutdown
Start-Sleep -Seconds 5
Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'
Write-Output 'Docker Desktop et WSL relances.'
$ready = $false
for ($i = 1; $i -le 60; $i++) {
    Start-Sleep -Seconds 5
    $out = & docker info 2>$null
    if ($LASTEXITCODE -eq 0) { $ready = $true; Write-Output "DOCKER_READY after $($i*5)s"; break }
}
if (-not $ready) { Write-Output 'DOCKER_NOT_READY after 300s' }
