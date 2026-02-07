# 生成 Acolyte 图标 (256x256 PNG -> ICO)
Add-Type -AssemblyName System.Drawing

$size = 256
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.TextRenderingHint = 'AntiAlias'

# 紫色渐变背景
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point(0, 0)),
  (New-Object System.Drawing.Point($size, $size)),
  [System.Drawing.Color]::FromArgb(99, 102, 241),
  [System.Drawing.Color]::FromArgb(139, 92, 246)
)

# 圆角矩形
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 48
$path.AddArc(0, 0, $r, $r, 180, 90)
$path.AddArc($size - $r, 0, $r, $r, 270, 90)
$path.AddArc($size - $r, $size - $r, $r, $r, 0, 90)
$path.AddArc(0, $size - $r, $r, $r, 90, 90)
$path.CloseFigure()
$g.FillPath($brush, $path)

# 白色 "A" 字母
$font = New-Object System.Drawing.Font('Segoe UI', 140, [System.Drawing.FontStyle]::Bold)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = 'Center'
$sf.LineAlignment = 'Center'
$rect = New-Object System.Drawing.RectangleF(0, -10, $size, $size)
$g.DrawString('A', $font, [System.Drawing.Brushes]::White, $rect, $sf)

$g.Dispose()

# 保存为 PNG
$pngPath = Join-Path $PSScriptRoot '..\assets\icon.png'
$bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

# 转换为 ICO
$icoPath = Join-Path $PSScriptRoot '..\assets\icon.ico'
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $ms.ToArray()
$ms.Dispose()

# ICO 文件格式
$ico = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ico)
$bw.Write([UInt16]0)      # reserved
$bw.Write([UInt16]1)      # type: icon
$bw.Write([UInt16]1)      # count
$bw.Write([byte]0)        # width (0=256)
$bw.Write([byte]0)        # height (0=256)
$bw.Write([byte]0)        # colors
$bw.Write([byte]0)        # reserved
$bw.Write([UInt16]1)      # planes
$bw.Write([UInt16]32)     # bpp
$bw.Write([UInt32]$pngBytes.Length)  # size
$bw.Write([UInt32]22)     # offset
$bw.Write($pngBytes)
$bw.Flush()

[System.IO.File]::WriteAllBytes($icoPath, $ico.ToArray())
$bw.Dispose()
$ico.Dispose()
$bmp.Dispose()

Write-Output "OK: icon.png + icon.ico"
