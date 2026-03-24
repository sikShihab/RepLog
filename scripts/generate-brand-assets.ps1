using namespace System.Drawing
using namespace System.Drawing.Drawing2D
using namespace System.Drawing.Imaging

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets\images'

$bg = [Color]::FromArgb(255, 11, 11, 15)
$bgTop = [Color]::FromArgb(255, 17, 19, 27)
$card = [Color]::FromArgb(255, 23, 27, 36)
$cardAlt = [Color]::FromArgb(255, 32, 38, 51)
$border = [Color]::FromArgb(34, 255, 255, 255)
$accent = [Color]::FromArgb(255, 53, 214, 255)
$accentStrong = [Color]::FromArgb(255, 20, 146, 255)
$text = [Color]::FromArgb(255, 246, 248, 255)
$textMuted = [Color]::FromArgb(180, 246, 248, 255)

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = [GraphicsPath]::new()
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Fill-Rounded([Graphics]$g, [Brush]$brush, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-RoundedPath $x $y $w $h $r
  $g.FillPath($brush, $path)
  $path.Dispose()
}

function Draw-Rounded([Graphics]$g, [Pen]$pen, [float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-RoundedPath $x $y $w $h $r
  $g.DrawPath($pen, $path)
  $path.Dispose()
}

function New-Canvas([int]$width, [int]$height) {
  $bmp = [Bitmap]::new($width, $height, [PixelFormat]::Format32bppArgb)
  $g = [Graphics]::FromImage($bmp)
  $g.SmoothingMode = [SmoothingMode]::AntiAlias
  $g.InterpolationMode = [InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [CompositingQuality]::HighQuality
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Draw-SoftGlow([Graphics]$g, [float]$cx, [float]$cy, [float]$radius, [Color]$color) {
  foreach ($layer in @(
    @{ Radius = $radius * 1.25; Alpha = 44 },
    @{ Radius = $radius * 0.92; Alpha = 30 },
    @{ Radius = $radius * 0.62; Alpha = 20 }
  )) {
    $size = $layer.Radius
    $x = $cx - ($size / 2)
    $y = $cy - ($size / 2)
    $path = [GraphicsPath]::new()
    $path.AddEllipse($x, $y, $size, $size)
    $brush = [PathGradientBrush]::new($path)
    $brush.CenterColor = [Color]::FromArgb($layer.Alpha, $color)
    $brush.SurroundColors = @([Color]::FromArgb(0, $color))
    $g.FillPath($brush, $path)
    $brush.Dispose()
    $path.Dispose()
  }
}

function Draw-BrandSymbol([Graphics]$g, [float]$centerX, [float]$centerY, [float]$scale, [switch]$TransparentBackground) {
  $panelSize = 520 * $scale
  $panelX = $centerX - ($panelSize / 2)
  $panelY = $centerY - ($panelSize / 2)
  $panelRadius = 124 * $scale

  if (-not $TransparentBackground) {
    Draw-SoftGlow $g $centerX ($centerY - 28 * $scale) (420 * $scale) $accent
    $panelBrush = [LinearGradientBrush]::new(
      [PointF]::new($panelX, $panelY),
      [PointF]::new($panelX + $panelSize, $panelY + $panelSize),
      $card,
      $bgTop
    )
    Fill-Rounded $g $panelBrush $panelX $panelY $panelSize $panelSize $panelRadius
    $panelBrush.Dispose()

    $edgePen = [Pen]::new([Color]::FromArgb(44, 255, 255, 255), 3)
    Draw-Rounded $g $edgePen $panelX $panelY $panelSize $panelSize $panelRadius
    $edgePen.Dispose()

    $accentPen = [Pen]::new([Color]::FromArgb(90, $accent), 4)
    $path = New-RoundedPath ($panelX + 20 * $scale) ($panelY + 20 * $scale) ($panelSize - 40 * $scale) ($panelSize - 40 * $scale) (104 * $scale)
    $g.DrawArc($accentPen, $panelX + 34 * $scale, $panelY + 34 * $scale, 180 * $scale, 180 * $scale, 180, 70)
    $accentPen.Dispose()
    $path.Dispose()
  }

  $symbolWidth = 360 * $scale
  $symbolHeight = 220 * $scale
  $left = $centerX - ($symbolWidth / 2)
  $top = $centerY - ($symbolHeight / 2)
  $barY = $top + 90 * $scale
  $barHeight = 42 * $scale
  $barBrush = [LinearGradientBrush]::new(
    [PointF]::new($left, $barY),
    [PointF]::new($left + $symbolWidth, $barY),
    $accent,
    $accentStrong
  )
  Fill-Rounded $g $barBrush ($left + 38 * $scale) $barY (284 * $scale) $barHeight (21 * $scale)
  $barBrush.Dispose()

  foreach ($slotIndex in 0..2) {
    $slotX = $centerX - (52 * $scale) + ($slotIndex * 38 * $scale)
    $slotBrush = [SolidBrush]::new([Color]::FromArgb(180, 10, 12, 18))
    Fill-Rounded $g $slotBrush $slotX ($barY + 11 * $scale) (18 * $scale) (20 * $scale) (9 * $scale)
    $slotBrush.Dispose()
  }

  $plateBrush = [LinearGradientBrush]::new(
    [PointF]::new($left, $top),
    [PointF]::new($left + 80 * $scale, $top + 140 * $scale),
    $accent,
    $accentStrong
  )

  $plateSets = @(
    @{ X = $left + 8 * $scale; Width = 28 * $scale; Height = 138 * $scale; Radius = 14 * $scale },
    @{ X = $left + 44 * $scale; Width = 42 * $scale; Height = 176 * $scale; Radius = 18 * $scale },
    @{ X = $left + 276 * $scale; Width = 42 * $scale; Height = 176 * $scale; Radius = 18 * $scale },
    @{ X = $left + 328 * $scale; Width = 28 * $scale; Height = 138 * $scale; Radius = 14 * $scale }
  )

  foreach ($plate in $plateSets) {
    $plateY = $centerY - ($plate.Height / 2)
    Fill-Rounded $g $plateBrush $plate.X $plateY $plate.Width $plate.Height $plate.Radius
  }
  $plateBrush.Dispose()

  $separatorPen = [Pen]::new([Color]::FromArgb(88, 255, 255, 255), 4 * $scale)
  $separatorPen.StartCap = [LineCap]::Round
  $separatorPen.EndCap = [LineCap]::Round
  $g.DrawLine($separatorPen, $left + 42 * $scale, $top + 36 * $scale, $left + 42 * $scale, $top + 184 * $scale)
  $g.DrawLine($separatorPen, $left + 318 * $scale, $top + 36 * $scale, $left + 318 * $scale, $top + 184 * $scale)
  $separatorPen.Dispose()
}

function Save-Png($bitmap, $path) {
  $bitmap.Save($path, [ImageFormat]::Png)
}

function Make-Icon() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics

  $bgBrush = [LinearGradientBrush]::new([PointF]::new(0, 0), [PointF]::new(1024, 1024), $bgTop, $bg)
  $g.FillRectangle($bgBrush, 0, 0, 1024, 1024)
  $bgBrush.Dispose()
  Draw-SoftGlow $g 512 210 520 $accent
  Draw-BrandSymbol $g 512 518 1.0

  Save-Png $bmp (Join-Path $assets 'icon.png')
  $g.Dispose()
  $bmp.Dispose()
}

function Make-AdaptiveIcon() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $g.Clear([Color]::Transparent)
  Draw-BrandSymbol $g 512 512 0.95 -TransparentBackground
  Save-Png $bmp (Join-Path $assets 'adaptive-icon.png')
  Save-Png $bmp (Join-Path $assets 'brand-mark.png')
  $g.Dispose()
  $bmp.Dispose()
}

function Make-Favicon() {
  $canvas = New-Canvas 64 64
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $bgBrush = [SolidBrush]::new($bg)
  $g.FillRectangle($bgBrush, 0, 0, 64, 64)
  $bgBrush.Dispose()
  Draw-BrandSymbol $g 32 34 0.06
  Save-Png $bmp (Join-Path $assets 'favicon.png')
  $g.Dispose()
  $bmp.Dispose()
}

function Make-Wordmark() {
  $canvas = New-Canvas 1600 600
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $g.Clear([Color]::Transparent)

  Draw-BrandSymbol $g 250 300 0.5 -TransparentBackground

  $titleFont = [Font]::new('Segoe UI', 84, [FontStyle]::Bold, [GraphicsUnit]::Pixel)
  $subtitleFont = [Font]::new('Segoe UI', 30, [FontStyle]::Regular, [GraphicsUnit]::Pixel)
  $accentBrush = [SolidBrush]::new($text)
  $mutedBrush = [SolidBrush]::new($textMuted)
  $g.DrawString('SetLog', $titleFont, $accentBrush, 420, 210)
  $g.DrawString('Track Every Rep', $subtitleFont, $mutedBrush, 426, 322)

  $lineBrush = [LinearGradientBrush]::new([PointF]::new(426, 372), [PointF]::new(760, 372), $accent, $accentStrong)
  Fill-Rounded $g $lineBrush 426 372 240 8 4

  $lineBrush.Dispose(); $titleFont.Dispose(); $subtitleFont.Dispose(); $accentBrush.Dispose(); $mutedBrush.Dispose()
  Save-Png $bmp (Join-Path $assets 'brand-wordmark.png')
  $g.Dispose(); $bmp.Dispose()
}

function Make-Splash() {
  $canvas = New-Canvas 1242 2436
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics

  $bgBrush = [LinearGradientBrush]::new([PointF]::new(0, 0), [PointF]::new(0, 2436), $bgTop, $bg)
  $g.FillRectangle($bgBrush, 0, 0, 1242, 2436)
  $bgBrush.Dispose()

  Draw-SoftGlow $g 621 560 860 $accent
  Draw-BrandSymbol $g 621 960 0.88

  $titleFont = [Font]::new('Segoe UI', 96, [FontStyle]::Bold, [GraphicsUnit]::Pixel)
  $subtitleFont = [Font]::new('Segoe UI', 40, [FontStyle]::Regular, [GraphicsUnit]::Pixel)
  $subtleFont = [Font]::new('Segoe UI', 28, [FontStyle]::Regular, [GraphicsUnit]::Pixel)

  $textBrush = [SolidBrush]::new($text)
  $mutedBrush = [SolidBrush]::new($textMuted)
  $veryMutedBrush = [SolidBrush]::new([Color]::FromArgb(130, 246, 248, 255))

  $format = [StringFormat]::new()
  $format.Alignment = [StringAlignment]::Center

  $g.DrawString('SetLog', $titleFont, $textBrush, [RectangleF]::new(0, 1320, 1242, 120), $format)
  $g.DrawString('Track Every Rep', $subtitleFont, $mutedBrush, [RectangleF]::new(0, 1450, 1242, 70), $format)
  $g.DrawString('Never lose your progress.', $subtleFont, $veryMutedBrush, [RectangleF]::new(0, 1525, 1242, 60), $format)

  $lineBrush = [LinearGradientBrush]::new([PointF]::new(460, 1612), [PointF]::new(782, 1612), $accent, $accentStrong)
  Fill-Rounded $g $lineBrush 460 1612 322 10 5

  $lineBrush.Dispose(); $titleFont.Dispose(); $subtitleFont.Dispose(); $subtleFont.Dispose(); $textBrush.Dispose(); $mutedBrush.Dispose(); $veryMutedBrush.Dispose(); $format.Dispose()
  Save-Png $bmp (Join-Path $assets 'splash.png')
  $g.Dispose(); $bmp.Dispose()
}

Make-Icon
Make-AdaptiveIcon
Make-Favicon
Make-Wordmark
Make-Splash
Write-Output 'SetLog brand assets generated.'


