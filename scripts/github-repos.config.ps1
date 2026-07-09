# GitHub repos — Hỗ trợ thủ tục hành chính (CTUT)
# Owner: TrongHoa108 — dùng để push & deploy
$script:GitHubOwner = 'TrongHoa108'
$script:GitHubRepos = @{
  Backend = 'hotrothutuchanhchinh-be'
  Frontend = 'hotrothutuchanhchinh-fe'
  Admin = 'hotrothutuchanhchinh-admin'
}

# Deploy: BE → Render | FE + Admin → Vercel
$script:DeployTargets = @{
  Backend = 'https://hotrothutuchanhchinh-be.onrender.com'
  Frontend = 'Vercel (hotrothutuchanhchinh-fe)'
  Admin = 'Vercel (hotrothutuchanhchinh-admin)'
}

function Get-GitHubRepoUrl {
  param([string]$Name)
  return "https://github.com/$($script:GitHubOwner)/$Name.git"
}

function Get-GitHubRepoWebUrl {
  param([string]$Name)
  return "https://github.com/$($script:GitHubOwner)/$Name"
}

# Ánh xạ thư mục local PM_TTHC2 → repo GitHub
$script:LocalToRepo = @{
  'server' = $script:GitHubRepos.Backend
  'client' = $script:GitHubRepos.Frontend
  'client-admin' = $script:GitHubRepos.Admin
}
