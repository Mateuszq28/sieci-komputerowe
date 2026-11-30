# Buduje tymczasowa kopie strony i wysyla na Twoje GitHub Pages TYLKO ZBUDOWANE PLIKI
# (bez zrodel, notatek i historii tego repozytorium).
#
# Uzycie:
#   .\publikuj.ps1 -Repo https://github.com/TWOJ-LOGIN/sieci-komputerowe
#   .\publikuj.ps1 -Repo ... -TylkoBuduj      # tylko zbuduj, nic nie wysylaj
param(
    [Parameter(Mandatory = $true)][string]$Repo,
    [switch]$TylkoBuduj
)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if ($Repo -notmatch '^https://github\.com/([^/]+)/([^/]+?)(\.git)?/?$') {
    throw 'Podaj adres w postaci https://github.com/LOGIN/NAZWA-REPO'
}
$login = $Matches[1]; $nazwa = $Matches[2]
if ($login -ieq 'BeNNeTTcik' -or $login -ieq 'TWOJ-LOGIN') {
    throw 'To nie jest Twoje repozytorium. Podaj swoj login.'
}
if ($nazwa -ieq "$login.github.io") {
    throw 'Uzyj zwyklej nazwy repozytorium, np. sieci-komputerowe.'
}

$env:STRONA_URL = "https://$($login.ToLower()).github.io"
$env:STRONA_BASE = "/$nazwa/"
$adres = "$($env:STRONA_URL)$($env:STRONA_BASE)"

if (-not (Test-Path node_modules)) { npm ci; if ($LASTEXITCODE) { throw 'npm ci nie powiodlo sie' } }
$wynik = Join-Path (Split-Path $PSScriptRoot -Parent) "$nazwa-strona"
$build = Join-Path $PSScriptRoot 'build'
npm run build -- --config docusaurus.config.tymczasowa.js --out-dir build
if ($LASTEXITCODE) { throw 'Budowanie nie powiodlo sie' }

# osobny folder z wlasnym, czystym gitem; .git zostaje miedzy publikacjami
New-Item -ItemType Directory -Force $wynik | Out-Null
$naszFolder = (Test-Path (Join-Path $wynik '.git')) -or (Test-Path (Join-Path $wynik '.nojekyll'))
if (-not $naszFolder -and (Get-ChildItem -Force $wynik)) {
    throw "Folder $wynik nie jest pusty i nie pochodzi z tego skryptu. Sprawdz go."
}
Get-ChildItem -Force $wynik | Where-Object Name -ne '.git' | Remove-Item -Recurse -Force
Copy-Item (Join-Path $build '*') $wynik -Recurse -Force
# bez tego pliku GitHub Pages pomija pliki zaczynajace sie od "_"
New-Item -ItemType File -Force (Join-Path $wynik '.nojekyll') | Out-Null

Write-Host "`nZbudowano do: $wynik"
if ($TylkoBuduj) { Write-Host "Nic nie wyslano. Docelowy adres: $adres"; return }

Write-Host "Za chwile pliki z tego folderu stana sie PUBLICZNE pod adresem: $adres"
$odp = Read-Host 'Czy masz zgode autora materialow i chcesz wyslac? (tak/nie)'
if ($odp -ne 'tak') { Write-Host 'Przerwano.'; return }

Set-Location $wynik
if (-not (Test-Path .git)) { git init -b gh-pages | Out-Null }
if (@(git remote) -contains 'origin') { git remote set-url origin $Repo } else { git remote add origin $Repo }
git add -A
git commit -m "Publikacja strony $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
git push -u origin gh-pages
if ($LASTEXITCODE) { throw 'git push nie powiodl sie (czy repozytorium istnieje?)' }
Write-Host "`nWyslano. Wlacz raz: repozytorium -> Settings -> Pages -> Deploy from a branch -> gh-pages / (root)."
Write-Host "Link dla studentow: ${adres}sieci/intro"
Write-Host "Zloty start:        ${adres}zloty-start.html"
