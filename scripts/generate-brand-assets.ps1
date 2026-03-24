using namespace System.Drawing
using namespace System.Drawing.Drawing2D
using namespace System.Drawing.Imaging

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets\images'
$marketing = Join-Path $root 'assets\marketing'

$bg = [Color]::FromArgb(255, 11, 11, 15)
$bgTop = [Color]::FromArgb(255, 17, 19, 27)
$card = [Color]::FromArgb(255, 23, 27, 36)
$cardAlt = [Color]::FromArgb(255, 32, 38, 51)
$cardSoft = [Color]::FromArgb(255, 38, 45, 58)
$border = [Color]::FromArgb(34, 255, 255, 255)
$accent = [Color]::FromArgb(255, 53, 214, 255)
$accentStrong = [Color]::FromArgb(255, 20, 146, 255)
$success = [Color]::FromArgb(255, 104, 240, 143)
$text = [Color]::FromArgb(255, 246, 248, 255)
$textMuted = [Color]::FromArgb(180, 246, 248, 255)
$textSoft = [Color]::FromArgb(132, 246, 248, 255)
$shadow = [Color]::FromArgb(180, 0, 0, 0)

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

function Fill-GradientBackground([Graphics]$g, [int]$width, [int]$height) {
  $bgBrush = [LinearGradientBrush]::new([PointF]::new(0, 0), [PointF]::new(0, $height), $bgTop, $bg)
  $g.FillRectangle($bgBrush, 0, 0, $width, $height)
  $bgBrush.Dispose()
}

function Draw-PanelShell([Graphics]$g, [float]$centerX, [float]$centerY, [float]$scale) {
  $panelSize = 520 * $scale
  $panelX = $centerX - ($panelSize / 2)
  $panelY = $centerY - ($panelSize / 2)
  $panelRadius = 124 * $scale

  Draw-SoftGlow $g $centerX ($centerY - 28 * $scale) (420 * $scale) $accent
  $panelBrush = [LinearGradientBrush]::new(
    [PointF]::new($panelX, $panelY),
    [PointF]::new($panelX + $panelSize, $panelY + $panelSize),
    $card,
    $bgTop
  )
  Fill-Rounded $g $panelBrush $panelX $panelY $panelSize $panelSize $panelRadius
  $panelBrush.Dispose()

  $edgePen = [Pen]::new([Color]::FromArgb(54, 255, 255, 255), 3)
  Draw-Rounded $g $edgePen $panelX $panelY $panelSize $panelSize $panelRadius
  $edgePen.Dispose()

  $accentPen = [Pen]::new([Color]::FromArgb(100, $accent), 4)
  $g.DrawArc($accentPen, $panelX + 34 * $scale, $panelY + 34 * $scale, 180 * $scale, 180 * $scale, 180, 70)
  $accentPen.Dispose()
}

function Draw-BrandSymbol([Graphics]$g, [float]$centerX, [float]$centerY, [float]$scale, [switch]$TransparentBackground) {
  if (-not $TransparentBackground) {
    Draw-PanelShell $g $centerX $centerY $scale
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

function Draw-Lettermark([Graphics]$g, [float]$centerX, [float]$centerY, [float]$scale, [switch]$TransparentBackground) {
  if (-not $TransparentBackground) {
    Draw-PanelShell $g $centerX $centerY $scale
  }

  $left = $centerX - (142 * $scale)
  $top = $centerY - (132 * $scale)
  $stroke = 34 * $scale
  $radius = 18 * $scale

  $accentBrush = [LinearGradientBrush]::new([PointF]::new($left, $top), [PointF]::new($left + 250 * $scale, $top + 250 * $scale), $accent, $accentStrong)
  Fill-Rounded $g $accentBrush $left ($top + 8 * $scale) $stroke (248 * $scale) $radius
  Fill-Rounded $g $accentBrush $left ($top + 222 * $scale) (126 * $scale) $stroke $radius
  Fill-Rounded $g $accentBrush ($left + 92 * $scale) ($top + 8 * $scale) (126 * $scale) $stroke $radius

  Fill-Rounded $g $accentBrush ($left + 232 * $scale) ($top + 8 * $scale) $stroke (248 * $scale) $radius
  Fill-Rounded $g $accentBrush ($left + 232 * $scale) ($top + 222 * $scale) (132 * $scale) $stroke $radius
  $accentBrush.Dispose()

  $dotBrush = [SolidBrush]::new([Color]::FromArgb(96, 255, 255, 255))
  foreach ($i in 0..2) {
    $g.FillEllipse($dotBrush, ($centerX - 24 * $scale) + ($i * 24 * $scale), $centerY + 114 * $scale, 8 * $scale, 8 * $scale)
  }
  $dotBrush.Dispose()
}

function Save-Png($bitmap, $path) {
  $bitmap.Save($path, [ImageFormat]::Png)
}

function New-FontPx([string]$family, [float]$size, [FontStyle]$style = [FontStyle]::Regular) {
  return [Font]::new($family, $size, $style, [GraphicsUnit]::Pixel)
}

function Draw-CenteredText([Graphics]$g, [string]$textValue, [Font]$font, [Brush]$brush, [float]$x, [float]$y, [float]$width, [float]$height) {
  $format = [StringFormat]::new()
  $format.Alignment = [StringAlignment]::Center
  $format.LineAlignment = [StringAlignment]::Near
  $g.DrawString($textValue, $font, $brush, [RectangleF]::new($x, $y, $width, $height), $format)
  $format.Dispose()
}

function Draw-LeftText([Graphics]$g, [string]$textValue, [Font]$font, [Brush]$brush, [float]$x, [float]$y) {
  $g.DrawString($textValue, $font, $brush, $x, $y)
}

function Make-Icon() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  Fill-GradientBackground $g 1024 1024
  Draw-SoftGlow $g 512 210 520 $accent
  Draw-BrandSymbol $g 512 518 1.0
  Save-Png $bmp (Join-Path $assets 'icon.png')
  $g.Dispose(); $bmp.Dispose()
}

function Make-LettermarkIcon() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  Fill-GradientBackground $g 1024 1024
  Draw-SoftGlow $g 512 210 520 $accent
  Draw-Lettermark $g 512 518 1.0
  Save-Png $bmp (Join-Path $assets 'icon-lettermark.png')
  $g.Dispose(); $bmp.Dispose()
}

function Make-AdaptiveIcon() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $g.Clear([Color]::Transparent)
  Draw-BrandSymbol $g 512 512 0.95 -TransparentBackground
  Save-Png $bmp (Join-Path $assets 'adaptive-icon.png')
  Save-Png $bmp (Join-Path $assets 'brand-mark.png')
  $g.Dispose(); $bmp.Dispose()
}

function Make-AdaptiveLettermark() {
  $canvas = New-Canvas 1024 1024
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $g.Clear([Color]::Transparent)
  Draw-Lettermark $g 512 512 0.95 -TransparentBackground
  Save-Png $bmp (Join-Path $assets 'adaptive-icon-lettermark.png')
  Save-Png $bmp (Join-Path $assets 'brand-lettermark.png')
  $g.Dispose(); $bmp.Dispose()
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
  $g.Dispose(); $bmp.Dispose()
}

function Make-Wordmark() {
  $canvas = New-Canvas 1600 600
  $bmp = $canvas.Bitmap
  $g = $canvas.Graphics
  $g.Clear([Color]::Transparent)
  Draw-BrandSymbol $g 250 300 0.5 -TransparentBackground
  $titleFont = New-FontPx 'Segoe UI' 84 ([FontStyle]::Bold)
  $subtitleFont = New-FontPx 'Segoe UI' 30
  $accentBrush = [SolidBrush]::new($text)
  $mutedBrush = [SolidBrush]::new($textMuted)
  Draw-LeftText $g 'SetLog' $titleFont $accentBrush 420 210
  Draw-LeftText $g 'Track Every Rep' $subtitleFont $mutedBrush 426 322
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
  Fill-GradientBackground $g 1242 2436
  Draw-SoftGlow $g 621 560 860 $accent
  Draw-BrandSymbol $g 621 960 0.88
  $titleFont = New-FontPx 'Segoe UI' 96 ([FontStyle]::Bold)
  $subtitleFont = New-FontPx 'Segoe UI' 40
  $subtleFont = New-FontPx 'Segoe UI' 28
  $textBrush = [SolidBrush]::new($text)
  $mutedBrush = [SolidBrush]::new($textMuted)
  $softBrush = [SolidBrush]::new($textSoft)
  Draw-CenteredText $g 'SetLog' $titleFont $textBrush 0 1320 1242 120
  Draw-CenteredText $g 'Track Every Rep' $subtitleFont $mutedBrush 0 1450 1242 70
  Draw-CenteredText $g 'Never lose your progress.' $subtleFont $softBrush 0 1525 1242 60
  $lineBrush = [LinearGradientBrush]::new([PointF]::new(460, 1612), [PointF]::new(782, 1612), $accent, $accentStrong)
  Fill-Rounded $g $lineBrush 460 1612 322 10 5
  $lineBrush.Dispose(); $titleFont.Dispose(); $subtitleFont.Dispose(); $subtleFont.Dispose(); $textBrush.Dispose(); $mutedBrush.Dispose(); $softBrush.Dispose()
  Save-Png $bmp (Join-Path $assets 'splash.png')
  $g.Dispose(); $bmp.Dispose()
}

function Draw-PhoneMock([Graphics]$g, [float]$x, [float]$y, [float]$w, [float]$h, [int]$variant) {
  $outerBrush = [SolidBrush]::new([Color]::FromArgb(255, 9, 10, 14))
  Fill-Rounded $g $outerBrush $x $y $w $h 78
  $outerBrush.Dispose()

  $innerBrush = [LinearGradientBrush]::new([PointF]::new($x, $y), [PointF]::new($x, $y + $h), $bgTop, $bg)
  Fill-Rounded $g $innerBrush ($x + 18) ($y + 18) ($w - 36) ($h - 36) 60
  $innerBrush.Dispose()

  $borderPen = [Pen]::new([Color]::FromArgb(54, 255, 255, 255), 2)
  Draw-Rounded $g $borderPen ($x + 18) ($y + 18) ($w - 36) ($h - 36) 60
  $borderPen.Dispose()

  $notchBrush = [SolidBrush]::new([Color]::FromArgb(255, 7, 8, 12))
  Fill-Rounded $g $notchBrush ($x + ($w / 2) - 84) ($y + 32) 168 30 14
  $notchBrush.Dispose()

  $screenX = $x + 44
  $screenY = $y + 92
  $screenW = $w - 88
  $fontTitle = New-FontPx 'Segoe UI' 24 ([FontStyle]::Bold)
  $fontBody = New-FontPx 'Segoe UI' 14
  $fontCaption = New-FontPx 'Segoe UI' 12 ([FontStyle]::Bold)
  $textBrush = [SolidBrush]::new($text)
  $mutedBrush = [SolidBrush]::new($textMuted)
  $softBrush = [SolidBrush]::new($textSoft)
  $accentBrush = [SolidBrush]::new($accent)
  $cardBrush = [SolidBrush]::new($card)
  $cardAltBrush = [SolidBrush]::new($cardAlt)
  $successBrush = [SolidBrush]::new($success)

  switch ($variant) {
    1 {
      Draw-LeftText $g 'Good Evening, Shihab' $fontTitle $textBrush $screenX ($screenY + 8)
      Draw-LeftText $g 'Consistency wins.' $fontBody $mutedBrush $screenX ($screenY + 42)
      Fill-Rounded $g $cardBrush $screenX ($screenY + 82) $screenW 118 28
      Draw-LeftText $g 'STREAK' $fontCaption $softBrush ($screenX + 24) ($screenY + 108)
      Draw-LeftText $g '5' (New-FontPx 'Segoe UI' 56 ([FontStyle]::Bold)) $textBrush ($screenX + 24) ($screenY + 126)
      Draw-LeftText $g 'Day Streak' $fontBody $mutedBrush ($screenX + 24) ($screenY + 184)
      Fill-Rounded $g $cardAltBrush $screenX ($screenY + 226) $screenW 188 32
      Draw-LeftText $g "TODAY'S WORKOUT" $fontCaption $accentBrush ($screenX + 24) ($screenY + 252)
      Draw-LeftText $g 'Push Day' (New-FontPx 'Segoe UI' 34 ([FontStyle]::Bold)) $textBrush ($screenX + 24) ($screenY + 278)
      Draw-LeftText $g '45 min  •  5 exercises' $fontBody $mutedBrush ($screenX + 24) ($screenY + 332)
      $ctaBrush = [LinearGradientBrush]::new([PointF]::new($screenX + 24, $screenY + 366), [PointF]::new($screenX + $screenW - 24, $screenY + 418), $accent, $accentStrong)
      Fill-Rounded $g $ctaBrush ($screenX + 24) ($screenY + 366) ($screenW - 48) 52 26
      $ctaBrush.Dispose()
      Draw-CenteredText $g 'Start Workout' (New-FontPx 'Segoe UI' 18 ([FontStyle]::Bold)) ([SolidBrush]::new($bg)) ($screenX + 24) ($screenY + 382) ($screenW - 48) 24
    }
    2 {
      Draw-LeftText $g 'Push Day' $fontTitle $textBrush $screenX ($screenY + 8)
      Draw-LeftText $g "Stay strong. You're doing great." $fontBody $mutedBrush $screenX ($screenY + 42)
      Fill-Rounded $g $cardAltBrush $screenX ($screenY + 82) $screenW 12 6
      $pBrush = [LinearGradientBrush]::new([PointF]::new($screenX, $screenY + 82), [PointF]::new($screenX + 250, $screenY + 82), $accent, $accentStrong)
      Fill-Rounded $g $pBrush $screenX ($screenY + 82) ($screenW * 0.54) 12 6
      $pBrush.Dispose()
      Draw-LeftText $g '2 / 5 exercises completed' $fontBody $mutedBrush $screenX ($screenY + 108)
      Fill-Rounded $g $cardBrush $screenX ($screenY + 148) $screenW 286 30
      Draw-LeftText $g 'Barbell Bench Press' (New-FontPx 'Segoe UI' 24 ([FontStyle]::Bold)) $textBrush ($screenX + 20) ($screenY + 172)
      Draw-LeftText $g '4 sets  •  6-8 reps  •  Rest 90s' $fontBody $mutedBrush ($screenX + 20) ($screenY + 208)
      for ($i = 0; $i -lt 3; $i++) {
        $rowY = $screenY + 242 + ($i * 58)
        $rowBrush = if ($i -eq 1) { [SolidBrush]::new($cardSoft) } else { [SolidBrush]::new($cardAlt) }
        Fill-Rounded $g $rowBrush ($screenX + 20) $rowY ($screenW - 40) 46 22
        if ($i -eq 1) {
          $pen = [Pen]::new($accent, 2)
          Draw-Rounded $g $pen ($screenX + 20) $rowY ($screenW - 40) 46 22
          $pen.Dispose()
        }
        $rowBrush.Dispose()
      }
      Fill-Rounded $g $successBrush ($screenX + $screenW - 96) ($screenY + 244) 40 42 20
      Fill-Rounded $g ([SolidBrush]::new($accent)) ($screenX + $screenW - 96) ($screenY + 302) 40 42 20
      Fill-Rounded $g $cardBrush $screenX ($screenY + 460) $screenW 124 30
      Draw-CenteredText $g 'REST 45' (New-FontPx 'Segoe UI' 34 ([FontStyle]::Bold)) $textBrush $screenX ($screenY + 496) $screenW 48
    }
    3 {
      Draw-LeftText $g 'Progress' $fontTitle $textBrush $screenX ($screenY + 8)
      Draw-LeftText $g "You're getting stronger" $fontBody $mutedBrush $screenX ($screenY + 42)
      Fill-Rounded $g $cardBrush $screenX ($screenY + 84) (($screenW - 12) / 2) 120 28
      Fill-Rounded $g $cardBrush ($screenX + (($screenW + 12) / 2)) ($screenY + 84) (($screenW - 12) / 2) 120 28
      Fill-Rounded $g $cardBrush $screenX ($screenY + 220) $screenW 220 30
      $chartPen = [Pen]::new($accent, 4)
      $chartPen.StartCap = [LineCap]::Round
      $chartPen.EndCap = [LineCap]::Round
      $g.DrawCurve($chartPen, @(
        [PointF]::new($screenX + 34, $screenY + 382),
        [PointF]::new($screenX + 114, $screenY + 346),
        [PointF]::new($screenX + 198, $screenY + 358),
        [PointF]::new($screenX + 286, $screenY + 298),
        [PointF]::new($screenX + 374, $screenY + 270)
      ))
      $chartPen.Dispose()
      Fill-Rounded $g $cardBrush $screenX ($screenY + 462) $screenW 78 24
      Fill-Rounded $g $cardBrush $screenX ($screenY + 552) $screenW 78 24
    }
    4 {
      Draw-LeftText $g 'Profile' $fontTitle $textBrush $screenX ($screenY + 8)
      $glowBrush = [SolidBrush]::new([Color]::FromArgb(38, $accent))
      $g.FillEllipse($glowBrush, $screenX + 120, $screenY + 86, 160, 160)
      $glowBrush.Dispose()
      $avatarBrush = [SolidBrush]::new($cardAlt)
      $g.FillEllipse($avatarBrush, $screenX + 138, $screenY + 104, 124, 124)
      $avatarBrush.Dispose()
      Draw-CenteredText $g 'SL' (New-FontPx 'Segoe UI' 42 ([FontStyle]::Bold)) $textBrush ($screenX + 138) ($screenY + 138) 124 50
      Draw-CenteredText $g 'Shihab Ahmed' (New-FontPx 'Segoe UI' 24 ([FontStyle]::Bold)) $textBrush $screenX ($screenY + 246) $screenW 42
      Draw-CenteredText $g 'Track Every Rep' $fontBody $mutedBrush $screenX ($screenY + 282) $screenW 24
      for ($i = 0; $i -lt 4; $i++) {
        Fill-Rounded $g $cardBrush $screenX ($screenY + 340 + ($i * 86)) $screenW 72 24
      }
      $ctaBrush = [LinearGradientBrush]::new([PointF]::new($screenX, $screenY + 702), [PointF]::new($screenX + $screenW, $screenY + 754), $accent, $accentStrong)
      Fill-Rounded $g $ctaBrush $screenX ($screenY + 702) $screenW 52 26
      $ctaBrush.Dispose()
    }
  }

  $fontTitle.Dispose(); $fontBody.Dispose(); $fontCaption.Dispose(); $textBrush.Dispose(); $mutedBrush.Dispose(); $softBrush.Dispose(); $accentBrush.Dispose(); $cardBrush.Dispose(); $cardAltBrush.Dispose(); $successBrush.Dispose()
}

function Make-StoreScreens() {
  $slides = @(
    @{ File = 'store-01-track-every-rep.png'; Title = 'Track Every Rep'; Subtitle = 'Never lose your progress.'; Variant = 1 },
    @{ File = 'store-02-follow-workouts.png'; Title = 'Follow Structured Workouts'; Subtitle = 'No trainer? No problem.'; Variant = 2 },
    @{ File = 'store-03-log-sets-fast.png'; Title = 'Log Sets in Seconds'; Subtitle = 'Fast, simple, no distractions.'; Variant = 2 },
    @{ File = 'store-04-see-progress.png'; Title = 'See Your Progress'; Subtitle = 'Stay consistent and improve.'; Variant = 3 }
  )

  foreach ($slide in $slides) {
    $canvas = New-Canvas 1290 2796
    $bmp = $canvas.Bitmap
    $g = $canvas.Graphics
    Fill-GradientBackground $g 1290 2796
    Draw-SoftGlow $g 645 420 920 $accent

    $titleFont = New-FontPx 'Segoe UI' 96 ([FontStyle]::Bold)
    $subtitleFont = New-FontPx 'Segoe UI' 42
    $eyebrowFont = New-FontPx 'Segoe UI' 24 ([FontStyle]::Bold)
    $textBrush = [SolidBrush]::new($text)
    $mutedBrush = [SolidBrush]::new($textMuted)
    $accentBrush = [SolidBrush]::new($accent)

    Draw-CenteredText $g 'SETLOG' $eyebrowFont $accentBrush 0 154 1290 40
    Draw-CenteredText $g $slide.Title $titleFont $textBrush 120 216 1050 120
    Draw-CenteredText $g $slide.Subtitle $subtitleFont $mutedBrush 180 356 930 70

    Draw-PhoneMock $g 245 560 800 1640 $slide.Variant

    if ($slide.File -eq 'store-03-log-sets-fast.png') {
      Draw-CenteredText $g 'Fast set flow with auto focus, instant rest timer, and clear active states.' (New-FontPx 'Segoe UI' 28) $mutedBrush 150 2300 990 100
    } elseif ($slide.File -eq 'store-04-see-progress.png') {
      Draw-CenteredText $g 'Clean charts, stronger stats, and streak-driven motivation.' (New-FontPx 'Segoe UI' 28) $mutedBrush 180 2300 930 100
    } else {
      Draw-CenteredText $g 'A premium gym companion designed to feel clean, fast, and rewarding every day.' (New-FontPx 'Segoe UI' 28) $mutedBrush 150 2300 990 100
    }

    $lineBrush = [LinearGradientBrush]::new([PointF]::new(465, 2448), [PointF]::new(825, 2448), $accent, $accentStrong)
    Fill-Rounded $g $lineBrush 465 2448 360 10 5

    $lineBrush.Dispose(); $titleFont.Dispose(); $subtitleFont.Dispose(); $eyebrowFont.Dispose(); $textBrush.Dispose(); $mutedBrush.Dispose(); $accentBrush.Dispose()
    Save-Png $bmp (Join-Path $marketing $slide.File)
    $g.Dispose(); $bmp.Dispose()
  }
}

Make-Icon
Make-LettermarkIcon
Make-AdaptiveIcon
Make-AdaptiveLettermark
Make-Favicon
Make-Wordmark
Make-Splash
Make-StoreScreens
Write-Output 'SetLog brand assets and store screens generated.'
