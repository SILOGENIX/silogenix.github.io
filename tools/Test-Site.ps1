# Run from any directory with PowerShell.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$issues = New-Object 'System.Collections.Generic.List[string]'
$pages = Get-ChildItem -LiteralPath $root -Filter '*.html'
foreach ($page in $pages) {
  $html = [IO.File]::ReadAllText($page.FullName)
  foreach ($pattern in @('<title\b', '<h1\b', '<main\b', '<meta\s+name="description"', 'rel="canonical"')) {
    $count = [regex]::Matches($html, $pattern, 'IgnoreCase').Count
    if ($count -ne 1) { $issues.Add("$($page.Name): expected one $pattern, found $count") }
  }
  $ids = [regex]::Matches($html, '\bid="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
  foreach ($duplicate in $ids | Group-Object | Where-Object Count -gt 1) {
    $issues.Add("$($page.Name): duplicate ID $($duplicate.Name)")
  }
  foreach ($reference in [regex]::Matches($html, '(?:href|src)="([^"]+)"')) {
    $path = $reference.Groups[1].Value.Split('#')[0].Split('?')[0]
    if (!$path -or $path -match '^(https?:|data:|mailto:|//)') { continue }
    if (!(Test-Path -LiteralPath (Join-Path $root ([Uri]::UnescapeDataString($path))))) {
      $issues.Add("$($page.Name): missing $path")
    }
  }
}
if ($issues.Count) {
  $issues | ForEach-Object { Write-Output $_ }
  exit 1
}
Write-Output "Passed static checks for $($pages.Count) HTML pages."