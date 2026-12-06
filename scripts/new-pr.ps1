[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param(
    [string]$Base = 'master',
    [string]$Title,
    [string]$Body,
    [switch]$Draft
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-CheckedCommand {
    param(
        [Parameter(Mandatory)]
        [string]$Command,
        [Parameter(Mandatory)]
        [string[]]$Arguments,
        [Parameter(Mandatory)]
        [string]$FailureMessage
    )

    $output = & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw $FailureMessage
    }

    return $output
}

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $repositoryRoot

try {
    foreach ($command in @('git', 'gh')) {
        if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
            throw "Required command '$command' was not found in PATH."
        }
    }

    $null = Invoke-CheckedCommand -Command 'gh' -Arguments @('auth', 'status') `
        -FailureMessage 'GitHub CLI is not authenticated. Run gh auth login first.'

    $branch = (Invoke-CheckedCommand -Command 'git' -Arguments @('branch', '--show-current') `
        -FailureMessage 'Could not determine the current Git branch.').Trim()
    if ([string]::IsNullOrWhiteSpace($branch) -or $branch -eq $Base) {
        throw "Switch to a feature branch before creating a PR (base: '$Base')."
    }

    $status = Invoke-CheckedCommand -Command 'git' -Arguments @('status', '--porcelain') `
        -FailureMessage 'Could not inspect the Git worktree.'
    if ($status) {
        throw 'Commit or discard all worktree changes before creating a PR.'
    }

    $upstream = (Invoke-CheckedCommand -Command 'git' `
        -Arguments @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}') `
        -FailureMessage 'The current branch has no upstream. Push it with git push -u origin <branch>.').Trim()
    if (-not $upstream.StartsWith('origin/')) {
        throw "Expected the branch to track origin; found '$upstream'."
    }

    $null = Invoke-CheckedCommand -Command 'git' -Arguments @('fetch', 'origin') `
        -FailureMessage 'Could not fetch the latest refs from origin.'

    $counts = (Invoke-CheckedCommand -Command 'git' -Arguments @('rev-list', '--left-right', '--count', "$upstream...HEAD") `
        -FailureMessage 'Could not compare the local branch with its upstream.' | Out-String).Trim() -split '\s+'
    if ($counts.Count -ne 2) {
        throw 'Could not parse the local/upstream commit counts.'
    }
    if ([int]$counts[0] -gt 0) {
        throw "The local branch is behind '$upstream'. Update it before creating a PR."
    }
    if ([int]$counts[1] -gt 0) {
        throw "The branch has unpushed commits. Push it with git push before creating a PR."
    }

    $baseRef = "refs/remotes/origin/$Base"
    $null = Invoke-CheckedCommand -Command 'git' -Arguments @('show-ref', '--verify', '--quiet', $baseRef) `
        -FailureMessage "Base branch '$Base' was not found on origin."
    $ahead = (Invoke-CheckedCommand -Command 'git' -Arguments @('rev-list', '--count', "origin/$Base..HEAD") `
        -FailureMessage "Could not compare the current branch with '$Base'.").Trim()
    if ([int]$ahead -eq 0) {
        throw "The current branch has no commits ahead of '$Base'."
    }

    $existingPr = Invoke-CheckedCommand -Command 'gh' `
        -Arguments @('pr', 'list', '--head', $branch, '--base', $Base, '--state', 'open', '--json', 'url', '--jq', '.[0].url // empty') `
        -FailureMessage 'Could not check for an existing pull request.'
    $existingUrl = ($existingPr -join '').Trim()
    if ($existingUrl) {
        Write-Output "An open pull request already exists: $existingUrl"
        return
    }

    $ghArguments = @('pr', 'create', '--base', $Base, '--head', $branch, '--fill')
    if (-not [string]::IsNullOrWhiteSpace($Title)) {
        $ghArguments += @('--title', $Title)
    }
    if (-not [string]::IsNullOrWhiteSpace($Body)) {
        $ghArguments += @('--body', $Body)
    }
    if ($Draft) {
        $ghArguments += '--draft'
    }

    if ($PSCmdlet.ShouldProcess("$branch -> $Base", 'Create GitHub pull request')) {
        Invoke-CheckedCommand -Command 'gh' -Arguments $ghArguments `
            -FailureMessage 'GitHub CLI failed to create the pull request.'
    }
}
finally {
    Pop-Location
}
