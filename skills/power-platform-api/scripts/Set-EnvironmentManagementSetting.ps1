<#
.SYNOPSIS
    Write (and verify) one or more Power Platform environment management settings —
    e.g. enable Power Apps code apps (powerApps_AllowCodeApps).

.DESCRIPTION
    Calls the Power Platform API Environment Management Settings endpoint
    (https://api.powerplatform.com/environmentmanagement/environments/<id>/settings).
    It writes each setting (PATCH, falling back to POST when the environment has no
    settings record yet) and then reads the values back to VERIFY the change actually
    took effect — a 200 on the write is not proof.

    Auth (see resources/authentication.md). Provide ONE of:
      -AccessToken <token>                          # you already have a bearer token
      -ClientId <id> -TenantId <id> -Interactive    # delegated sign-in (MSAL.PS)
      -ClientId <id> -TenantId <id> -ClientSecret . # service principal (client creds)

    The token must be for scope https://api.powerplatform.com/.default and carry BOTH
    delegated permissions: EnvironmentManagement.Settings.ReadWrite (for the POST/PATCH
    write) AND EnvironmentManagement.Settings.Read (for the GET read-back verify). The
    write scope ALONE returns 403 on the read. For a service principal, an RBAC role such
    as environment admin on the target environment applies instead of delegated scopes.

.PARAMETER EnvironmentId
    The environment (GUID) whose settings to change.

.PARAMETER Settings
    A hashtable of settingName = value pairs, e.g. @{ powerApps_AllowCodeApps = $true }.

.PARAMETER ApiVersion
    API version (default 2022-03-01-preview; 2024-10-01 also works).

.EXAMPLE
    ./Set-EnvironmentManagementSetting.ps1 -EnvironmentId $envId `
      -Settings @{ powerApps_AllowCodeApps = $true } `
      -ClientId $appId -TenantId $tenantId -Interactive

.EXAMPLE
    ./Set-EnvironmentManagementSetting.ps1 -EnvironmentId $envId `
      -Settings @{ powerApps_AllowCodeApps = $true } -AccessToken $token
#>
[CmdletBinding(DefaultParameterSetName = 'Token')]
param(
    [Parameter(Mandatory)] [string]    $EnvironmentId,
    [Parameter(Mandatory)] [hashtable] $Settings,

    [Parameter(ParameterSetName = 'Token', Mandatory)] [string] $AccessToken,

    [Parameter(ParameterSetName = 'Interactive', Mandatory)] [Parameter(ParameterSetName = 'ClientSecret', Mandatory)] [string] $ClientId,
    [Parameter(ParameterSetName = 'Interactive', Mandatory)] [Parameter(ParameterSetName = 'ClientSecret', Mandatory)] [string] $TenantId,
    [Parameter(ParameterSetName = 'Interactive', Mandatory)] [switch] $Interactive,
    [Parameter(ParameterSetName = 'ClientSecret', Mandatory)] [string] $ClientSecret,

    [string] $ApiVersion = '2022-03-01-preview'
)

$ErrorActionPreference = 'Stop'
$Resource = 'https://api.powerplatform.com'

function Get-Token {
    switch ($PSCmdlet.ParameterSetName) {
        'Token' { return $AccessToken }
        'Interactive' {
            Import-Module MSAL.PS -ErrorAction Stop
            return (Get-MsalToken -ClientId $ClientId -TenantId $TenantId -Scope "$Resource/.default" -Interactive).AccessToken
        }
        'ClientSecret' {
            $body = @{
                client_id     = $ClientId
                scope         = "$Resource/.default"
                client_secret = $ClientSecret
                grant_type    = 'client_credentials'
            }
            $resp = Invoke-RestMethod -Method Post `
                -Uri "https://login.microsoftonline.com/$TenantId/oauth2/v2.0/token" `
                -ContentType 'application/x-www-form-urlencoded' -Body $body
            return $resp.access_token
        }
    }
}

$token   = Get-Token
$headers = @{ Authorization = "Bearer $token" }
$base    = "$Resource/environmentmanagement/environments/$EnvironmentId/settings?api-version=$ApiVersion"
$body    = ($Settings | ConvertTo-Json -Depth 5)

Write-Host "Writing settings to environment $EnvironmentId : $body"
try {
    Invoke-RestMethod -Method Patch -Uri $base -Headers $headers -ContentType 'application/json' -Body $body | Out-Null
}
catch {
    # No settings record yet → create it with POST, then it exists for future PATCHes.
    Write-Host "PATCH failed ($($_.Exception.Message)); creating the settings record with POST."
    Invoke-RestMethod -Method Post -Uri $base -Headers $headers -ContentType 'application/json' -Body $body | Out-Null
}

# Read back to VERIFY every requested key landed on its desired value.
# The GET wraps values: { objectResult: [ { Id, <SettingKey>: value } ] } — the setting
# lives inside objectResult[0], NOT at the root — and the response key may be PascalCased
# (PowerApps_AllowCodeApps) even when you wrote it camelCased, so match case-insensitively.
# Fall back to a flat body for forward-compatibility if the wrapper ever goes away.
$select = ($Settings.Keys -join ',')
$read   = Invoke-RestMethod -Method Get -Uri "$base&`$select=$select" -Headers $headers
$record = if ($read.PSObject.Properties.Name -contains 'objectResult') { $read.objectResult[0] } else { $read }

$failed = @()
foreach ($k in $Settings.Keys) {
    $prop   = $record.PSObject.Properties | Where-Object { $_.Name -ieq $k } | Select-Object -First 1
    $actual = if ($prop) { $prop.Value } else { $null }
    if ("$actual" -ne "$($Settings[$k])") { $failed += $k }
}
if ($failed.Count -gt 0) {
    throw "Setting(s) did not take effect: $($failed -join ', '). Check the token scopes (EnvironmentManagement.Settings.Read for the read-back AND .ReadWrite for the write) and the caller's rights on the environment."
}

Write-Host "OK — verified: $select"
$record
