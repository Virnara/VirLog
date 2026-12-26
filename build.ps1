$ErrorActionPreference = "Stop"

$SdkRoot     = "C:\Android\Sdk"
$BuildTools  = "$SdkRoot\build-tools\36.0.0"
$PlatformJar = "$SdkRoot\platforms\android-36\android.jar"
$OutputApk   = Join-Path $PSScriptRoot "VirLog-v1.0.apk"

# Simpan virlog.jks di luar repo publik & pakai yang sama tiap kali update versi
$Keystore    = Join-Path $PSScriptRoot "virlog.jks"
$KeyAlias    = "virlog"
$KeyPass     = "virlog123" # ganti kalau ingin password sendiri

$BuildDir = Join-Path $PSScriptRoot "build"
if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Path "$BuildDir\gen", "$BuildDir\classes", "$BuildDir\dex" | Out-Null

if (-not (Test-Path $Keystore)) {
    Write-Host "[1/6] Membuat keystore virlog.jks..."
    keytool -genkeypair -v -keystore $Keystore -alias $KeyAlias `
        -keyalg RSA -keysize 2048 -validity 10000 `
        -storepass $KeyPass -keypass $KeyPass `
        -dname "CN=Virnara,O=Personal,C=ID"
    if ($LASTEXITCODE -ne 0) { throw "keytool gagal" }
}

Write-Host "[2/6] aapt2 compile & link..."
& "$BuildTools\aapt2.exe" compile --dir (Join-Path $PSScriptRoot "res") -o "$BuildDir\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile gagal" }

& "$BuildTools\aapt2.exe" link `
    -o "$BuildDir\base.apk" `
    -I $PlatformJar `
    --manifest (Join-Path $PSScriptRoot "AndroidManifest.xml") `
    --java "$BuildDir\gen" `
    -A (Join-Path $PSScriptRoot "assets") `
    "$BuildDir\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link gagal" }

Write-Host "[3/6] javac..."
$JavaFiles = @(
    Get-ChildItem -Recurse -Path (Join-Path $PSScriptRoot "src"), "$BuildDir\gen" -Filter "*.java" |
    ForEach-Object { $_.FullName }
)
& javac -encoding UTF-8 -source 11 -target 11 -classpath $PlatformJar -d "$BuildDir\classes" $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac gagal" }

Write-Host "[4/6] d8..."
$ClassFiles = @(
    Get-ChildItem -Recurse -Path "$BuildDir\classes" -Filter "*.class" |
    ForEach-Object { $_.FullName }
)
& "$BuildTools\d8.bat" --release --min-api 24 --lib $PlatformJar --output "$BuildDir\dex" $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 gagal" }

Write-Host "[5/6] Mengemas & zipalign..."
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$BaseZip = [System.IO.Compression.ZipFile]::Open("$BuildDir\base.apk", [System.IO.Compression.ZipArchiveMode]::Read)
$OutStream = [System.IO.File]::Open("$BuildDir\unsigned.apk", [System.IO.FileMode]::Create)
$OutZip = New-Object System.IO.Compression.ZipArchive($OutStream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($entry in $BaseZip.Entries) {
        $level = if ($entry.FullName -eq "resources.arsc" -or $entry.CompressedLength -eq $entry.Length) {
            [System.IO.Compression.CompressionLevel]::NoCompression
        } else {
            [System.IO.Compression.CompressionLevel]::Optimal
        }
        $newEntry = $OutZip.CreateEntry($entry.FullName, $level)
        $src = $entry.Open(); $dst = $newEntry.Open()
        try { $src.CopyTo($dst) } finally { $src.Dispose(); $dst.Dispose() }
    }
    $dexEntry = $OutZip.CreateEntry("classes.dex", [System.IO.Compression.CompressionLevel]::Optimal)
    $dexSrc = [System.IO.File]::OpenRead("$BuildDir\dex\classes.dex")
    $dexDst = $dexEntry.Open()
    try { $dexSrc.CopyTo($dexDst) } finally { $dexSrc.Dispose(); $dexDst.Dispose() }
} finally {
    $BaseZip.Dispose()
    $OutZip.Dispose()
    $OutStream.Dispose()
}

& "$BuildTools\zipalign.exe" -p -f 4 "$BuildDir\unsigned.apk" "$BuildDir\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign gagal" }

Write-Host "[6/6] apksigner..."
& "$BuildTools\apksigner.bat" sign `
    --ks $Keystore --ks-key-alias $KeyAlias `
    --ks-pass "pass:$KeyPass" --key-pass "pass:$KeyPass" `
    --out $OutputApk "$BuildDir\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "apksigner sign gagal" }

& "$BuildTools\apksigner.bat" verify $OutputApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify gagal" }

$sizeKB = [Math]::Round((Get-Item $OutputApk).Length / 1KB, 1)
Write-Host "Selesai! APK: $OutputApk ($sizeKB KB)" -ForegroundColor Green
