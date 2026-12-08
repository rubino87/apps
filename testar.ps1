# Servidor local para testar os apps no PC e no iPhone (mesmo Wi-Fi). Ctrl+C para parar.
param([int]$Porta = 8000)
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -eq 'Dhcp' } | Select-Object -First 1).IPAddress
Write-Host "No PC:     http://localhost:$Porta/apps/"
if ($ip) { Write-Host "No iPhone: http://${ip}:$Porta/apps/  (se nao abrir, liberar a porta no Firewall do Windows)" }
python -m http.server $Porta --directory $PSScriptRoot
