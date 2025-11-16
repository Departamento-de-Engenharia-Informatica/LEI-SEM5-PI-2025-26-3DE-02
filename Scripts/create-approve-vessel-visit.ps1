# Create and approve a vessel visit (interactive)
# Usage: Open PowerShell, run this script. It will ask for a JWT and NIF.

param()

try {
    $base = Read-Host -Prompt "API base URL (default: http://localhost:5000)"
    if ([string]::IsNullOrWhiteSpace($base)) { $base = "http://localhost:5000" }
    # Normalize base URL: add scheme if missing, reject scheme-only inputs, trim trailing slash
    if ($base -match '^[a-zA-Z]+:$') {
        Write-Warning "Provided base looks like a scheme only (e.g. 'http:'). Using default http://localhost:5000 instead."
        $base = 'http://localhost:5000'
    }
    if ($base -notmatch '://') { $base = "http://$base" }
    $base = $base.TrimEnd('/')
    Write-Host "Using API base URL: $base"

    $token = Read-Host -Prompt "Paste your JWT access token (Bearer token)"
    if ([string]::IsNullOrWhiteSpace($token)) { Write-Error "Token is required"; exit 1 }

    $nif = Read-Host -Prompt "Shipping Agent Representative NIF (e.g. 252595556)"
    if ([string]::IsNullOrWhiteSpace($nif)) { Write-Error "NIF is required"; exit 1 }

    # Verify representative exists
    try {
        Write-Host "Checking representative with ID $nif..."
        $rep = Invoke-RestMethod -Uri "$base/api/representative/$nif" -Headers @{ Authorization = "Bearer $token" }
        Write-Host "Representative found: $($rep.Name ?? $rep.ShortName ?? $rep.citizenId)"
    } catch {
        Write-Warning "Representative with ID $nif not found or inaccessible. Create the representative first or provide a different NIF."
        if ($_.Exception.Response -ne $null) {
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                $sr = New-Object System.IO.StreamReader($stream)
                $bodyText = $sr.ReadToEnd()
                Write-Host "API response: $bodyText"
            } catch { }
        }
        exit 1
    }

    Write-Host "Listing vessel records to pick an IMO..."
    $vessels = Invoke-RestMethod -Uri "$base/api/vessel-record" -Headers @{ Authorization = "Bearer $token" }
    if ($vessels -and $vessels.Count -gt 0) {
        $imoChoice = $vessels[0].ImoNumber
        Write-Host "Picked IMO = $imoChoice (first in list)"
        $vessels | Select-Object ImoNumber, Name | Format-Table
    } else {
        Write-Warning "No vessel records found via API. You must create a vessel record or provide an IMO manually."
        $imoChoice = Read-Host -Prompt "Enter IMO number to use (e.g. IMO 9074729)"
        if ([string]::IsNullOrWhiteSpace($imoChoice)) { Write-Error "IMO is required"; exit 1 }
    }

    Write-Host "Listing docks..."
    $docks = Invoke-RestMethod -Uri "$base/api/dock" -Headers @{ Authorization = "Bearer $token" }
    if ($docks -and $docks.Count -gt 0) {
        $dockId = $docks[0].Id
        Write-Host "Picked DockId = $dockId (first in list)"
        Write-Host "Available docks:"
        $docks | Select-Object Id, Name | Format-Table
    } else {
        Write-Warning "No docks found via API. Set `\$dockId` manually and re-run."
        exit 1
    }

    Write-Host "Listing staff members..."
    $staff = Invoke-RestMethod -Uri "$base/api/staffmember" -Headers @{ Authorization = "Bearer $token" }
    if ($staff -and $staff.Count -gt 0) {
        $officerId = $staff[0].Id
        Write-Host "Picked OfficerId = $officerId (first in list)"
        Write-Host "Available staff members:"
        $staff | Select-Object Id, ShortName, Email | Format-Table
    } else {
        Write-Warning "No staff-members found via API. Set `\$officerId` manually and re-run."
        exit 1
    }

    # Optionally allow user to override the chosen dock/officer
    $override = Read-Host -Prompt "Use these values? (Y to continue, O to override IDs, anything else to cancel)"
    if ($override -match '^[Oo]') {
        $dockId = Read-Host -Prompt "Enter DockId"
        $officerId = Read-Host -Prompt "Enter OfficerId"
    } elseif ($override -notmatch '^[Yy]') {
        Write-Host "Cancelled by user."; exit 0
    }

    Write-Host "Creating vessel visit (ShippingAgentRepresentativeId = $nif)..."
    $create = @{
        ImoNumber = "IMO 3423239"
        EstimatedArrival = "2025-11-21T22:30:00Z"
        EstimatedDeparture = "2025-11-21T23:30:00Z"
        ShippingAgentRepresentativeId = $nif
        CargoManifests = @(
            @{
                Type = "Loading"
                Containers = @(
                    @{
                        ContainerID = "MSKU3881445"
                        CargoDescription = "Refrigerated fruit"
                        CargoType = "Reefer"
                        Bay = 1
                        Row = 1
                        Tier = 1
                    }
                )
            }
        )
        CrewMembers = @()
    }

    $body = $create | ConvertTo-Json -Depth 12

    $resp = Invoke-RestMethod -Uri "$base/api/vessel-visits" -Method Post -Body $body -ContentType 'application/json' -Headers @{ Authorization = "Bearer $token" }

    if (-not $resp) {
        Write-Error "Create returned no response. Check API logs or validation errors."
        exit 1
    }

    # Accept either camelCase or PascalCase id
    $visitId = $null
    if ($resp -is [System.Collections.IDictionary]) {
        if ($resp.ContainsKey('id')) { $visitId = $resp['id'] }
        if (-not $visitId -and $resp.ContainsKey('Id')) { $visitId = $resp['Id'] }
    } else {
        $visitId = $resp.id; if (-not $visitId) { $visitId = $resp.Id }
    }

    if (-not $visitId) { Write-Error "Could not determine created visit id. Response:"; $resp | ConvertTo-Json; exit 1 }

    Write-Host "Created vessel visit with id: $visitId"

    # Submit the vessel visit as the Shipping Agent representative so it can be approved
    Write-Host "Submitting vessel visit id $visitId as representative $nif..."
    try {
        $submitResp = Invoke-RestMethod -Uri "$base/api/vessel-visits/$visitId/submit?representativeId=$nif" -Method Post -Headers @{ Authorization = "Bearer $token" }
        Write-Host "Submit response:"; $submitResp | ConvertTo-Json
    } catch {
        Write-Error "Submit failed: $($_.Exception.Message)"
        if ($_.Exception.Response -ne $null) {
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                $sr = New-Object System.IO.StreamReader($stream)
                $bodyText = $sr.ReadToEnd()
                Write-Host "Response body: $bodyText"
            } catch { }
        }
        exit 1
    }

    # Ask whether to use the same token for approval or prompt for an approver token
    $useSame = Read-Host -Prompt "Use the same JWT to approve the visit? (Y to use same, N to provide approver token)"
    if ($useSame -match '^[Nn]') {
        $approverToken = Read-Host -Prompt "Paste approver JWT (PortAuthorityOfficer token)"
        if ([string]::IsNullOrWhiteSpace($approverToken)) { Write-Error "Approver token is required"; exit 1 }
    } else {
        $approverToken = $token
    }

    Write-Host "Approving vessel visit id $visitId with OfficerId=$officerId and DockId=$dockId..."

    $approveBody = @{ OfficerId = $officerId; DockId = $dockId } | ConvertTo-Json

    $approved = Invoke-RestMethod -Uri "$base/api/vessel-visits/$visitId/approve" -Method Post -Body $approveBody -ContentType 'application/json' -Headers @{ Authorization = "Bearer $approverToken" }

    Write-Host "Approve response:"; $approved | ConvertTo-Json
    Write-Host "Done. Vessel visit should now be in status Approved."

} catch {
    Write-Error "Request failed: $($_.Exception.Message)"
    if ($_.Exception.Response -ne $null) {
        try {
            $stream = $_.Exception.Response.GetResponseStream()
            $sr = New-Object System.IO.StreamReader($stream)
            $bodyText = $sr.ReadToEnd()
            Write-Host "Response body: $bodyText"
        } catch { }
    }
    exit 1
}
