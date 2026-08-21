$port = 8080
$folder = "C:\Users\bthe66065\.gemini\antigravity\scratch\nakhon_nayok_resorts_sheet"
$votesFile = Join-Path $folder "votes.json"

if (!(Test-Path $votesFile)) {
    [System.IO.File]::WriteAllText($votesFile, "[]", [System.Text.Encoding]::UTF8)
}

$listener = New-Object System.Net.HttpListener

try { $listener.Prefixes.Add("http://localhost:$port/") } catch {}
try { $listener.Prefixes.Add("http://127.0.0.1:$port/") } catch {}

try {
    Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -ne '127.0.0.1' -and $_.IPAddress -notlike '169.254.*' } | ForEach-Object {
        $ip = $_.IPAddress
        try {
            $listener.Prefixes.Add("http://$ip`:$port/")
        } catch {}
    }
} catch {}

try {
    $listener.Prefixes.Add("http://+:$port/")
} catch {}

try {
    $listener.Start()
    Write-Host "Server running at http://localhost:$port/"
} catch {
    Write-Host "Failed to start listener: $_"
    exit 1
}

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $response.Headers.Add("Access-Control-Allow-Origin", "*")
        $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")

        if ($request.HttpMethod -eq "OPTIONS") {
            $response.StatusCode = 200
            $response.OutputStream.Close()
            continue
        }

        $path = $request.Url.LocalPath
        $clientIp = $request.RemoteEndPoint.Address.ToString()

        if ($path -eq "/api/votes") {
            if ($request.HttpMethod -eq "GET") {
                $response.ContentType = "application/json; charset=utf-8"
                $jsonText = [System.IO.File]::ReadAllText($votesFile, [System.Text.Encoding]::UTF8)
                $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonText)
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            }
            elseif ($request.HttpMethod -eq "POST") {
                $reader = New-Object System.IO.StreamReader($request.InputStream, $request.ContentEncoding)
                $body = $reader.ReadToEnd()
                $payload = $body | ConvertFrom-Json

                $rawJson = [System.IO.File]::ReadAllText($votesFile, [System.Text.Encoding]::UTF8)
                $existing = $rawJson | ConvertFrom-Json
                if ($null -eq $existing) { $existing = @() }

                $newList = @()
                foreach ($item in $existing) {
                    if ($item.ip -ne $clientIp) {
                        $newList += $item
                    }
                }

                if ($payload.resortId) {
                    $newRec = [PSCustomObject]@{
                        ip = $clientIp
                        name = if ($payload.name) { $payload.name } else { "ผู้ใช้วง LAN ($clientIp)" }
                        resortId = $payload.resortId
                        time = (Get-Date).ToString("dd/MM/yyyy HH:mm")
                    }
                    $newList += $newRec
                }

                $updatedJson = $newList | ConvertTo-Json -Depth 5
                [System.IO.File]::WriteAllText($votesFile, $updatedJson, [System.Text.Encoding]::UTF8)

                $response.StatusCode = 200
                $resBytes = [System.Text.Encoding]::UTF8.GetBytes($updatedJson)
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $resBytes.Length
                $response.OutputStream.Write($resBytes, 0, $resBytes.Length)
            }
            $response.OutputStream.Close()
            continue
        }
        
        if ($path -eq "/api/reset-votes") {
            if ($request.HttpMethod -eq "POST") {
                [System.IO.File]::WriteAllText($votesFile, "[]", [System.Text.Encoding]::UTF8)
                $response.StatusCode = 200
                $resBytes = [System.Text.Encoding]::UTF8.GetBytes('{"status":"reset"}')
                $response.ContentType = "application/json; charset=utf-8"
                $response.ContentLength64 = $resBytes.Length
                $response.OutputStream.Write($resBytes, 0, $resBytes.Length)
            }
            $response.OutputStream.Close()
            continue
        }

        if ($path -eq "/") { $path = "/index.html" }
        $filePath = Join-Path $folder $path.Substring(1)

        if (Test-Path $filePath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            switch ($ext) {
                ".html" { $response.ContentType = "text/html; charset=utf-8" }
                ".css"  { $response.ContentType = "text/css; charset=utf-8" }
                ".js"   { $response.ContentType = "application/javascript; charset=utf-8" }
                ".json" { $response.ContentType = "application/json; charset=utf-8" }
                default { $response.ContentType = "application/octet-stream" }
            }
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
        }
        $response.OutputStream.Close()
    } catch {
    }
}
