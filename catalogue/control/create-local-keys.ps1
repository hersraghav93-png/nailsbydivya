param([Parameter(Mandatory=$true)][string]$Directory)
$ErrorActionPreference='Stop'
$catalogueRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$catalogueKeyDirectory=[IO.Path]::GetFullPath($Directory)
if (!$catalogueKeyDirectory.StartsWith($catalogueRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Keys must stay inside the project verification directory' }
if (Test-Path -LiteralPath $catalogueKeyDirectory) { throw 'Refusing to overwrite an existing key directory' }
[IO.Directory]::CreateDirectory($catalogueKeyDirectory) | Out-Null
$catalogueIdentity=[Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $catalogueKeyDirectory /inheritance:r /grant:r "${catalogueIdentity}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict local key access' }
$cataloguePublic=@{}
foreach ($catalogueRole in @('publisher','operator')) {
  $cataloguePair=(& node -e 'const c=require("crypto"),p=c.generateKeyPairSync("ed25519");process.stdout.write(JSON.stringify({private:p.privateKey.export({type:"pkcs8",format:"der"}).toString("base64"),public:p.publicKey.export({type:"spki",format:"der"}).toString("base64")}))') | ConvertFrom-Json
  $catalogueSecure=ConvertTo-SecureString -String $cataloguePair.private -AsPlainText -Force
  $catalogueSecure | ConvertFrom-SecureString | Set-Content -LiteralPath (Join-Path $catalogueKeyDirectory "$catalogueRole.dpapi")
  $cataloguePublic[$catalogueRole]=$cataloguePair.public
  $cataloguePair=$null
}
$cataloguePublic['expiresAt']=[DateTime]::UtcNow.AddDays(7).ToString('o')
$cataloguePublic | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $catalogueKeyDirectory 'public.json')
Write-Output 'Created two staging-only acceptance keys; private material is DPAPI protected and was not printed.'
