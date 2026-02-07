# 屏幕截图脚本
param(
  [string]$OutPath,
  [int]$ScreenIndex = 0
)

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
