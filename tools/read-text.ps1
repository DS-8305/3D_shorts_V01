# Read one base64 JPEG from the parent process. No image or text is written to disk.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType=WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetGenericArguments().Count -eq 1 -and
  $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1'
} | Select-Object -First 1
function Wait-StudioOperation($Operation, $ResultType) {
  $task = $asTask.MakeGenericMethod($ResultType).Invoke($null,@($Operation))
  $task.GetAwaiter().GetResult()
}
$language = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages |
  Sort-Object { if ($_.LanguageTag -like 'ko*') {0} elseif ($_.LanguageTag -like 'en*') {1} else {2} } |
  Select-Object -First 1
if (!$language) { throw 'OCR language missing' }
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($language)
$bytes = [Convert]::FromBase64String([Console]::ReadLine())
$memory = [System.IO.MemoryStream]::new($bytes,$false)
$stream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($memory)
try {
  $decoder = Wait-StudioOperation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  if (($decoder.PixelWidth * $decoder.PixelHeight) -gt 6000000 -or $decoder.PixelHeight -gt 3000 -or $decoder.PixelWidth -gt 3000) {throw 'Bitmap too large'}
  $bitmap = Wait-StudioOperation ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  try {
    $result = Wait-StudioOperation ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $lines = @($result.Lines | ForEach-Object { $_.Text })
    [Console]::WriteLine((ConvertTo-Json -InputObject @{language=$language.LanguageTag; lines=$lines} -Compress))
  } finally { $bitmap.Dispose() }
} finally { $stream.Dispose(); $memory.Dispose() }
