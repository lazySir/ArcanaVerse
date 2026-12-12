$ErrorActionPreference = 'Stop'
$arcanaRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$arcanaDist = Join-Path $arcanaRoot 'dist'
$arcanaPackage = Get-Content -Raw -LiteralPath (Join-Path $arcanaRoot 'package.json') | ConvertFrom-Json
$arcanaVersion = [string]$arcanaPackage.version
if ($arcanaVersion -notmatch '^[0-9]+[.][0-9]+[.][0-9]+$') { throw 'Release version must be three numeric components.' }
if (-not (Test-Path -LiteralPath (Join-Path $arcanaDist 'index.html'))) { throw 'Build dist/index.html before packaging.' }

$arcanaOutput = Join-Path $arcanaRoot '.local'
[IO.Directory]::CreateDirectory($arcanaOutput) | Out-Null
$arcanaZipPath = Join-Path $arcanaOutput "ArcanaVerse-web-$arcanaVersion.zip"
if (Test-Path -LiteralPath $arcanaZipPath) { Remove-Item -LiteralPath $arcanaZipPath }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($arcanaDist, $arcanaZipPath, [IO.Compression.CompressionLevel]::Optimal, $false)

$arcanaFiles = @(Get-ChildItem -LiteralPath $arcanaDist -File -Recurse)
$arcanaArchive = [IO.Compression.ZipFile]::OpenRead($arcanaZipPath)
try {
  $arcanaEntries = @($arcanaArchive.Entries | Where-Object { $_.Name -ne '' })
  if ($arcanaEntries.Count -ne $arcanaFiles.Count) { throw 'Archive file count differs from dist.' }
  foreach ($arcanaFile in $arcanaFiles) {
    $arcanaRelative = $arcanaFile.FullName.Substring($arcanaDist.Length + 1).Replace('\', '/')
    $arcanaEntry = @($arcanaEntries | Where-Object { $_.FullName.Replace('\', '/') -ceq $arcanaRelative })
    if ($arcanaEntry.Count -ne 1) { throw "Missing or duplicate archive entry: $arcanaRelative" }
    $arcanaStream = $arcanaEntry[0].Open()
    $arcanaHasher = [Security.Cryptography.SHA256]::Create()
    try { $arcanaEntryHash = [BitConverter]::ToString($arcanaHasher.ComputeHash($arcanaStream)).Replace('-', '') }
    finally { $arcanaStream.Dispose(); $arcanaHasher.Dispose() }
    if ($arcanaEntryHash -cne (Get-FileHash -LiteralPath $arcanaFile.FullName -Algorithm SHA256).Hash) {
      throw "Archive content differs from dist: $arcanaRelative"
    }
  }
} finally { $arcanaArchive.Dispose() }

$arcanaManifest = [ordered]@{
  version = $arcanaVersion
  file = [IO.Path]::GetFileName($arcanaZipPath)
  files = $arcanaFiles.Count
  bytes = (Get-Item -LiteralPath $arcanaZipPath).Length
  sha256 = (Get-FileHash -LiteralPath $arcanaZipPath -Algorithm SHA256).Hash
  verifiedAgainstDist = $true
}
$arcanaJson = $arcanaManifest | ConvertTo-Json
$arcanaJson | Set-Content -LiteralPath (Join-Path $arcanaOutput "release-package-$arcanaVersion.json") -Encoding UTF8
$arcanaJson
