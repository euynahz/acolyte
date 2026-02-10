# 屏幕截图脚本 (DPI-aware)
param(
  [string]$OutPath,
  [int]$ScreenIndex = 0
)

# 声明 Per-Monitor DPI Awareness，避免高DPI下截黑图
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class DpiHelper {
    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [DllImport("shcore.dll")]
    public static extern int SetProcessDpiAwareness(int awareness);
}
"@ -ErrorAction SilentlyContinue

# 优先用 Per-Monitor (2)，失败则回退到 SetProcessDPIAware
try {
    [DpiHelper]::SetProcessDpiAwareness(2) | Out-Null
} catch {
    try { [DpiHelper]::SetProcessDPIAware() | Out-Null } catch {}
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$screens = [System.Windows.Forms.Screen]::AllScreens
$idx = [Math]::Min($ScreenIndex, $screens.Length - 1)
$s = $screens[$idx]

$bmp = New-Object System.Drawing.Bitmap(
  $s.Bounds.Width, $s.Bounds.Height
)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen(
  $s.Bounds.Location,
  [System.Drawing.Point]::Empty,
  $s.Bounds.Size
)
$g.Dispose()
$bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()

Write-Output "OK"
