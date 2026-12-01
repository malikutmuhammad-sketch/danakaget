param(
  [int]$Port = 8080
)

$ErrorActionPreference = "Stop"
$rootDir = [System.IO.Path]::GetFullPath($PSScriptRoot)

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/manifest+json; charset=utf-8"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
}

$listener = $null
foreach ($candidate in @($Port, 8081, 8888)) {
  try {
    $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $candidate)
    $listener.Start()
    $Port = $candidate
    break
  } catch {
    $listener = $null
  }
}

if (-not $listener) {
  Write-Host "Gagal membuka port server (8080/8081/8888)." -ForegroundColor Red
  exit 1
}

$ips = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
  Where-Object { $_.OperationalStatus -eq "Up" -and $_.NetworkInterfaceType -ne "Loopback" } |
  ForEach-Object { $_.GetIPProperties().UnicastAddresses } |
  Where-Object { $_.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork } |
  ForEach-Object { $_.Address.IPAddressToString } |
  Select-Object -Unique

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  DANA KAGET - SERVER LOKAL AKTIF" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Buka di browser HP (pastikan 1 Wi-Fi dengan laptop):"
foreach ($ip in $ips) {
  Write-Host "  -> http://${ip}:${Port}" -ForegroundColor Yellow
}
Write-Host "Di laptop ini:"
Write-Host "  -> http://localhost:${Port}" -ForegroundColor White
Write-Host ""
Write-Host "Lalu di browser HP pilih 'Tambahkan ke Layar Utama' / 'Install App'."
Write-Host "Tekan Ctrl+C untuk menghentikan server."
Write-Host ""

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        $client.Close()
        continue
      }
      while ($true) {
        $headerLine = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($headerLine)) { break }
      }

      $parts = $requestLine.Split(" ")
      $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
      $cleanPath = $rawPath.Split("?")[0]
      if ($cleanPath -eq "/" -or $cleanPath -eq "") { $cleanPath = "/index.html" }

      $relPath = $cleanPath.TrimStart("/").Replace("/", "\")
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $rootDir $relPath))

      if (-not $fullPath.StartsWith($rootDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
        $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $respHeader = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($notFound.Length)`r`nConnection: close`r`n`r`n"
        $hb = [System.Text.Encoding]::ASCII.GetBytes($respHeader)
        $stream.Write($hb, 0, $hb.Length)
        $stream.Write($notFound, 0, $notFound.Length)
      } else {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $mime = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $respHeader = "HTTP/1.1 200 OK`r`nContent-Type: ${mime}`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
        $hb = [System.Text.Encoding]::ASCII.GetBytes($respHeader)
        $stream.Write($hb, 0, $hb.Length)
        $stream.Write($bytes, 0, $bytes.Length)
      }
      $stream.Flush()
    } catch {
      # Ignore disconnected client errors
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
