# Chạy một lần sau khi accept lời mời GitHub:
#   cd d:\file_hoc\Nam_4\Thuc_tap\PM_TTHC2
#   powershell -ExecutionPolicy Bypass -File .\scripts\setup-github-access.ps1

. "$PSScriptRoot\github-repos.config.ps1"

$cloneRoot = Join-Path (Split-Path $PSScriptRoot -Parent) 'github-clones'
New-Item -ItemType Directory -Force -Path $cloneRoot | Out-Null

Write-Host "`n=== Kiem tra quyen truy cap GitHub ===" -ForegroundColor Cyan
Write-Host "Tai khoan Git global: $(git config --global user.name) <$(git config --global user.email)>`n"

$allOk = $true
foreach ($key in @('Backend', 'Frontend', 'Admin')) {
  $repoName = $script:GitHubRepos[$key]
  $url = Get-GitHubRepoUrl $repoName
  Write-Host "[$key] $url"

  $result = git ls-remote --heads $url 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "  LOI: Chua truy cap duoc (can dang nhap GitHub)" -ForegroundColor Red
    Write-Host "  $result" -ForegroundColor DarkRed
    $allOk = $false
    continue
  }

  $branches = ($result | ForEach-Object { if ($_ -match 'refs/heads/(.+)$') { $matches[1] } }) -join ', '
  Write-Host "  OK — branches: $branches" -ForegroundColor Green

  $target = Join-Path $cloneRoot $repoName
  if (-not (Test-Path $target)) {
    Write-Host "  Dang clone ve: $target"
    git clone $url $target
  } else {
    Write-Host "  Da co clone: $target"
  }
}

Write-Host ""
if (-not $allOk) {
  Write-Host "=== CAN DANG NHAP GITHUB (chi lam 1 lan) ===" -ForegroundColor Yellow
  Write-Host @"
1. Cai GitHub CLI (tuy chon): winget install GitHub.cli
2. Dang nhap:
   gh auth login
   (Chon: GitHub.com -> HTTPS -> Login with browser)

HOAC dung Personal Access Token:
   https://github.com/settings/tokens
   Quyen: repo (full control of private repositories)
   Khi git clone/push, username = GitHub username, password = token

3. Accept loi moi collaborator neu chua: email GitHub invitation

4. Chay lai script nay.
"@
  exit 1
}

Write-Host "=== San sang — co the push code tu PM_TTHC2 len cac repo ===" -ForegroundColor Green
Write-Host "Clone folder: $cloneRoot"
exit 0
