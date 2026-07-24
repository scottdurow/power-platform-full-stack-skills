<#
.SYNOPSIS
  Local web server for the Workflow Debug Visualizer. Serves this folder over
  http://localhost:<Port>/ and opens the viewer.

.PARAMETER Port
  Port to bind. Default 8765.

.PARAMETER NoBrowser
  Don't auto-open the default browser.

.EXAMPLE
  ./Serve.ps1
  ./Serve.ps1 -Port 8766
#>
param(
  [int]$Port = 8765,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$scriptDir = $PSScriptRoot

$listener = New-Object System.Net.HttpListener
$prefix   = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
try {
  $listener.Start()
} catch {
  Write-Error "Failed to bind $prefix - $($_.Exception.Message)"
  Write-Host "Try a different port:  pwsh ./Serve.ps1 -Port 8766" -ForegroundColor Yellow
  exit 1
}

Write-Host "Workflow Debug Visualizer running at $prefix" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop." -ForegroundColor Yellow

if (-not $NoBrowser) {
  Start-Process $prefix | Out-Null
}

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.ico'  = 'image/x-icon'
  '.txt'  = 'text/plain; charset=utf-8'
}

try {
  while ($listener.IsListening) {
    $ctx  = $listener.GetContext()
    $req  = $ctx.Request
    $resp = $ctx.Response
    try {
      $path = $req.Url.AbsolutePath
      if ($path -eq '/' -or [string]::IsNullOrEmpty($path)) { $path = '/viewer.html' }

      # Sanitize - prevent directory traversal
      $rel = $path.TrimStart('/').Replace('/', [IO.Path]::DirectorySeparatorChar)
      $full = Join-Path $scriptDir $rel
      $fullResolved = [IO.Path]::GetFullPath($full)
      $baseResolved = [IO.Path]::GetFullPath($scriptDir)
      if (-not $fullResolved.StartsWith($baseResolved)) {
        $resp.StatusCode = 403
        $resp.Close(); continue
      }

      # If it's a directory, try /index.json (for the traces folder listing)
      if (Test-Path -LiteralPath $full -PathType Container) {
        $idx = Join-Path $full 'index.json'
        if (Test-Path -LiteralPath $idx) { $full = $idx }
      }

      if (Test-Path -LiteralPath $full -PathType Leaf) {
        $ext = [IO.Path]::GetExtension($full).ToLower()
        $resp.ContentType = $mime[$ext]
        if (-not $resp.ContentType) { $resp.ContentType = 'application/octet-stream' }
        $resp.Headers.Add('Cache-Control', 'no-cache')
        $bytes = [IO.File]::ReadAllBytes($full)
        $resp.ContentLength64 = $bytes.Length
        $resp.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $resp.StatusCode = 404
        $msg = [Text.Encoding]::UTF8.GetBytes("404: $path")
        $resp.OutputStream.Write($msg, 0, $msg.Length)
      }
    } catch {
      $resp.StatusCode = 500
      $msg = [Text.Encoding]::UTF8.GetBytes("Error: $($_.Exception.Message)")
      $resp.OutputStream.Write($msg, 0, $msg.Length)
    } finally {
      $resp.Close()
    }
  }
} finally {
  $listener.Stop()
  Write-Host "Server stopped." -ForegroundColor Yellow
}
