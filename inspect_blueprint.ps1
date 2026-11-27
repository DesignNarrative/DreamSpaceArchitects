Add-Type -AssemblyName System.Drawing

$src = New-Object System.Drawing.Bitmap("C:\Users\Admin\.gemini\antigravity\brain\5e5154fc-f96b-40e9-ba06-5f233502319a\.user_uploaded\media_1794981692555_c623f10f.jpg")
Write-Host "Image size: $($src.Width)x$($src.Height)"

# Let's inspect coordinates of button: orange color is around R=234, G=88, B=12 or similar
$minBx = $src.Width; $maxBx = 0; $minBy = $src.Height; $maxBy = 0
for ($y = 0; $y -lt $src.Height; $y++) {
    for ($x = 0; $x -lt $src.Width; $x++) {
        $c = $src.GetPixel($x, $y)
        # Check if orange button color
        if ($c.R -gt 220 -and $c.G -gt 70 -and $c.G -lt 120 -and $c.B -lt 40) {
            if ($x -lt $minBx) { $minBx = $x }
            if ($x -gt $maxBx) { $maxBx = $x }
            if ($y -lt $minBy) { $minBy = $y }
            if ($y -gt $maxBy) { $maxBy = $y }
        }
    }
}
Write-Host "Button bounding box: x=$minBx..$maxBx, y=$minBy..$maxBy"

# The blueprint itself: the paper is white/greyish lines on paper
# Let's see the rolled edge of the blueprint at the top:
# Where does the blueprint paper actually start?
$src.Dispose()
