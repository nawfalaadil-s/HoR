$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$FrontendDir = Resolve-Path (Join-Path $ScriptDir "..")
$AndroidDir = Join-Path $FrontendDir "android"

$ToolsBase = if (Test-Path "D:\") { "D:\" } else { $env:LOCALAPPDATA }
$ToolsRoot = Join-Path $ToolsBase "HouseOfRavanaAndroidTools"
$JdkRoot = Join-Path $ToolsRoot "jdk-21"
$SdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } elseif ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } else { Join-Path $ToolsRoot "android-sdk" }
$env:GRADLE_USER_HOME = Join-Path $ToolsRoot "gradle-home"

New-Item -ItemType Directory -Force -Path $ToolsRoot | Out-Null
New-Item -ItemType Directory -Force -Path $SdkRoot | Out-Null

# 1. Ensure JDK 21 is available
$JavaBin = Get-Command java -ErrorAction SilentlyContinue
if (-not $JavaBin) {
    $ExistingJdk = Get-ChildItem -Path $JdkRoot -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $ExistingJdk) {
        Write-Host "Downloading Eclipse Temurin JDK 21 (Windows x64)..."
        $JdkZip = Join-Path $ToolsRoot "temurin-jdk21.zip"
        Invoke-WebRequest -Uri "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse" -OutFile $JdkZip -UseBasicParsing
        Write-Host "Extracting JDK 21..."
        Expand-Archive -Path $JdkZip -DestinationPath $JdkRoot -Force
        Remove-Item $JdkZip -Force
        $ExistingJdk = Get-ChildItem -Path $JdkRoot -Directory | Select-Object -First 1
    }
    $env:JAVA_HOME = $ExistingJdk.FullName
    $env:PATH = "$($env:JAVA_HOME)\bin;$($env:PATH)"
}
Write-Host "Using Java:"
java -version

# 2. Ensure Android Command-Line Tools & SDK 37 (or 36 fallback) are available
$CmdlineLatest = Join-Path $SdkRoot "cmdline-tools\latest"
$SdkManager = Join-Path $CmdlineLatest "bin\sdkmanager.bat"
if (-not (Test-Path $SdkManager)) {
    Write-Host "Downloading Android Command-Line Tools..."
    $CmdZip = Join-Path $ToolsRoot "commandlinetools-win.zip"
    $ExtractTmp = Join-Path $ToolsRoot "cmdline-extract"
    Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $CmdZip -UseBasicParsing
    if (Test-Path $ExtractTmp) { Remove-Item $ExtractTmp -Recurse -Force }
    Expand-Archive -Path $CmdZip -DestinationPath $ExtractTmp -Force
    Remove-Item $CmdZip -Force
    New-Item -ItemType Directory -Force -Path (Join-Path $SdkRoot "cmdline-tools") | Out-Null
    if (Test-Path $CmdlineLatest) { Remove-Item $CmdlineLatest -Recurse -Force }
    Move-Item (Join-Path $ExtractTmp "cmdline-tools") $CmdlineLatest
    Remove-Item $ExtractTmp -Recurse -Force
}

$env:ANDROID_HOME = $SdkRoot
$env:ANDROID_SDK_ROOT = $SdkRoot
$env:PATH = "$SdkRoot\platform-tools;$CmdlineLatest\bin;$($env:PATH)"

Write-Host "Accepting Android SDK licenses and installing platform-tools, android-37, build-tools;37.0.0..."
$LicenseAnswers = ("y`n" * 20)
$LicenseAnswers | & $SdkManager "--sdk_root=$SdkRoot" --licenses | Out-Null
& $SdkManager "--sdk_root=$SdkRoot" "platform-tools" "platforms;android-37" "build-tools;37.0.0"

# 3. Sync Capacitor assets
Push-Location $FrontendDir
try {
    $env:CAPACITOR_TELEMETRY = "off"
    npm run android:sync
    if ($LASTEXITCODE -ne 0) { throw "npm run android:sync failed" }
} finally {
    Pop-Location
}

# 4. Build Debug APK with Gradle wrapper
Push-Location $AndroidDir
try {
    Set-Content -Path (Join-Path $AndroidDir "local.properties") -Value ("sdk.dir=" + ($SdkRoot -replace '\\', '\\')) -Encoding ASCII
    & .\gradlew.bat assembleDebug --no-daemon
    if ($LASTEXITCODE -ne 0) { throw "Gradle assembleDebug failed" }
} finally {
    Pop-Location
}

$ApkPath = Join-Path $AndroidDir "app\build\outputs\apk\debug\app-debug.apk"
if (-not (Test-Path $ApkPath)) {
    throw "Expected APK not found at $ApkPath"
}

$OutDir = Join-Path $FrontendDir "release-apk"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$FriendlyApk = Join-Path $OutDir "HouseOfRavana-debug.apk"
Copy-Item -Path $ApkPath -Destination $FriendlyApk -Force

Write-Host ""
Write-Host "SUCCESS! Debug APK generated at:"
Write-Host "  $ApkPath"
Write-Host "  $FriendlyApk"
