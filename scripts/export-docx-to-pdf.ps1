param(
  [Parameter(Mandatory = $true)]
  [string]$InputPath,

  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = 'Stop'

$inputResolved = (Resolve-Path $InputPath).Path
$outputResolved = [System.IO.Path]::GetFullPath($OutputPath)

$word = $null
$document = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $document = $word.Documents.Open($inputResolved)
  $wdFormatPDF = 17
  $document.SaveAs([string]$outputResolved, [int]$wdFormatPDF)
  $document.Close()
} finally {
  if ($document -ne $null) {
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($document) | Out-Null
  }
  if ($word -ne $null) {
    $word.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
  }
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
}

Get-Item $outputResolved | Select-Object FullName, Length, LastWriteTime
