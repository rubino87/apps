# Cria um app novo a partir de _modelo/
# Uso: .\novo-app.ps1 -Nome lista-compras -Titulo "Compras" -Cor "#34C759"
param(
  [Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]+$')][string]$Nome,
  [Parameter(Mandatory)][string]$Titulo,
  [ValidatePattern('^#[0-9A-Fa-f]{6}$')][string]$Cor = '#007AFF'
)
$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$destino = Join-Path $raiz "apps\$Nome"
if (Test-Path $destino) { throw "Ja existe: $destino" }

New-Item -ItemType Directory -Force (Join-Path $raiz 'apps') | Out-Null
Copy-Item (Join-Path $raiz '_modelo') $destino -Recurse

# Troca os marcadores (arquivos em UTF-8 sem BOM)
$utf8 = New-Object System.Text.UTF8Encoding($false)
Get-ChildItem $destino -File -Recurse | Where-Object { $_.Extension -in '.html','.css','.js','.webmanifest','.md' } | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName, $utf8)
  $t = $t.Replace('__NOME__', $Nome).Replace('__TITULO__', $Titulo).Replace('__COR__', $Cor)
  [IO.File]::WriteAllText($_.FullName, $t, $utf8)
}

# Icones PNG (o iOS nao aceita SVG na Tela de Inicio): fundo na cor + inicial do titulo
Add-Type -AssemblyName System.Drawing
$pastaIcones = Join-Path $destino 'icones'
New-Item -ItemType Directory -Force $pastaIcones | Out-Null
$letra = $Titulo.Substring(0,1).ToUpper()
foreach ($tam in 180,192,512) {
  $bmp = New-Object System.Drawing.Bitmap $tam, $tam
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml($Cor))
  $fonte = New-Object System.Drawing.Font 'Segoe UI Semibold', ($tam * 0.42), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = 'Center'; $fmt.LineAlignment = 'Center'
  $g.DrawString($letra, $fonte, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF 0, 0, $tam, $tam), $fmt)
  $bmp.Save((Join-Path $pastaIcones "icon-$tam.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

Write-Host "App criado em $destino"
Write-Host "Proximo: preencher apps\$Nome\BRIEF.md e testar com .\testar.ps1"
