# OSATI Database Backup Utility
$BackupDir = "data/backups"
$SourceDB = "data/osati.db"
$MaxBackups = 7

if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
    Write-Host "Created backup directory: $BackupDir" -ForegroundColor Gray
}

if (!(Test-Path $SourceDB)) {
    Write-Host "Error: Source database not found at $SourceDB" -ForegroundColor Red
    exit 1
}

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = Join-Path $BackupDir "osati_$Timestamp.db"

# Perform backup
Copy-Item $SourceDB $BackupFile
Write-Host "✅ Backup created: $BackupFile" -ForegroundColor Green

# Cleanup old backups (keep only latest $MaxBackups)
$OldBackups = Get-ChildItem $BackupDir -Filter "osati_*.db" | Sort-Object LastWriteTime -Descending | Select-Object -Skip $MaxBackups
if ($OldBackups) {
    foreach ($File in $OldBackups) {
        Remove-Item $File.FullName
        Write-Host "🗑️ Deleted old backup: $($File.Name)" -ForegroundColor Gray
    }
}
