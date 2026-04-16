# PowerShell script to download Amharic number sounds
Write-Host "Downloading Amharic number sounds..." -ForegroundColor Green

# Create sounds folder
New-Item -ItemType Directory -Force -Path "sounds" | Out-Null

# Amharic number words 1-20 (for testing)
$numbers = @{
    "1" = "አንድ"
    "2" = "ሁለት"
    "3" = "ሶስት"
    "4" = "አራት"
    "5" = "አምስት"
    "6" = "ስድስት"
    "7" = "ሰባት"
    "8" = "ስምንት"
    "9" = "ዘጠኝ"
    "10" = "አስር"
    "11" = "አስራ አንድ"
    "12" = "አስራ ሁለት"
    "13" = "አስራ ሶስት"
    "14" = "አስራ አራት"
    "15" = "አስራ አምስት"
    "16" = "አስራ ስድስት"
    "17" = "አስራ ሰባት"
    "18" = "አስራ ስምንት"
    "19" = "አስራ ዘጠኝ"
    "20" = "ሃያ"
}

foreach ($num in $numbers.Keys | Sort-Object {[int]$_}) {
    $word = $numbers[$num]
    $url = "https://translate.google.com/translate_tts?ie=UTF-8&tl=am&client=tw-ob&q=" + [System.Web.HttpUtility]::UrlEncode($word)
    $output = "sounds\$num.mp3"
    
    Write-Host "Downloading $num : $word" -ForegroundColor Yellow
    try {
        Invoke-WebRequest -Uri $url -OutFile $output -UserAgent "Mozilla/5.0"
        Write-Host "  Saved to $output" -ForegroundColor Green
        Start-Sleep -Seconds 1
    }
    catch {
        Write-Host "  Failed to download $num" -ForegroundColor Red
    }
}

Write-Host "`nDone! Check the sounds folder." -ForegroundColor Green