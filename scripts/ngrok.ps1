# Starts the ngrok tunnel used by LIFF and the LINE webhook.
#
# Only one tunnel, to the frontend (port 3000). The frontend forwards /api/* to
# the backend (see Frontend/next.config.ts), so the LINE webhook
# (/api/v1/webhooks/line) still reaches the backend through it.
# Do NOT add a second tunnel to the backend on the same URL: ngrok then splits
# traffic between the two, and LIFF randomly opens the backend ("Cannot GET /").
#
# Usage (from Backend/):
#   powershell -ExecutionPolicy Bypass -File scripts\ngrok.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\ngrok.ps1 -Port 3001

param(
  [int]$Port = 3000
)

$ngrok = 'C:\ngrok\ngrok.exe'
if (-not (Test-Path $ngrok)) {
  $cmd = Get-Command ngrok -ErrorAction SilentlyContinue
  if (-not $cmd) { Write-Error 'ngrok not found. Install it to C:\ngrok\ngrok.exe or add it to PATH.'; exit 1 }
  $ngrok = $cmd.Source
}

$running = Get-Process ngrok -ErrorAction SilentlyContinue
if ($running) {
  Write-Host "ngrok is already running (pid $($running.Id -join ', ')). Stop it first, or ngrok will refuse to start." -ForegroundColor Yellow
  exit 1
}

if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
  Write-Host "Warning: nothing is listening on port $Port yet. Start the frontend (npm run dev in Frontend/)." -ForegroundColor Yellow
}

Write-Host "Starting ngrok -> http://localhost:$Port"
& $ngrok http $Port
