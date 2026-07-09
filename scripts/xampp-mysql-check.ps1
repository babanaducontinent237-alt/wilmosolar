# Diagnostic MySQL XAMPP (Windows)
# Executer dans PowerShell :  powershell -ExecutionPolicy Bypass -File scripts\xampp-mysql-check.ps1

$mysqlBin = "C:\xampp\mysql\bin"
$dataDir = "C:\xampp\mysql\data"
$errFiles = Get-ChildItem "$dataDir\*.err" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending

Write-Host "=== XAMPP MySQL Diagnostic ===" -ForegroundColor Cyan

# 1. Port 3306
Write-Host "`n[1] Port 3306"
$port = netstat -ano | Select-String ":3306"
if ($port) {
    Write-Host "Port 3306 OCCUPE :" -ForegroundColor Yellow
    $port | ForEach-Object { Write-Host $_ }
    Write-Host "Solution: Arreter l autre service MySQL (Services Windows) ou changer le port dans my.ini"
} else {
    Write-Host "Port 3306 libre" -ForegroundColor Green
}

# 2. Processus MySQL
Write-Host "`n[2] Processus mysqld"
Get-Process mysqld -ErrorAction SilentlyContinue | Format-Table Id, ProcessName, StartTime

# 3. Dernier log erreur
Write-Host "`n[3] Dernieres lignes du log MySQL"
if ($errFiles) {
    $latest = $errFiles[0]
    Write-Host "Fichier: $($latest.FullName)"
    Get-Content $latest.FullName -Tail 25
} else {
    Write-Host "Aucun fichier .err trouve dans $dataDir"
}

# 4. Tentative demarrage
Write-Host "`n[4] Demarrage MySQL via XAMPP"
if (Test-Path "C:\xampp\mysql_start.bat") {
    Start-Process -FilePath "C:\xampp\mysql_start.bat" -WindowStyle Hidden
    Start-Sleep -Seconds 4
    $portAfter = netstat -ano | Select-String ":3306"
    if ($portAfter) {
        Write-Host "MySQL demarre avec succes" -ForegroundColor Green
    } else {
        Write-Host "MySQL n a pas demarre. Verifiez le log ci-dessus." -ForegroundColor Red
        Write-Host "Causes frequentes:"
        Write-Host "  - Un autre MySQL/MariaDB utilise deja le port 3306"
        Write-Host "  - Fichiers corrompus: supprimer ib_logfile0/1 (apres backup) puis redemarrer"
        Write-Host "  - Lancer XAMPP Control Panel en tant qu administrateur"
    }
} else {
    Write-Host "mysql_start.bat introuvable"
}

Write-Host "`n[5] Test connexion Node"
Set-Location $PSScriptRoot\..
if (Test-Path ".env") {
    node -e "require('dotenv').config(); const m=require('mysql2/promise'); m.createConnection({host:process.env.DB_HOST,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME}).then(async c=>{console.log('Connexion OK ->', process.env.DB_NAME); await c.end();}).catch(e=>console.log('Echec:', e.code, e.message));"
} else {
    Write-Host "Fichier .env manquant. Copiez .env.example vers .env"
}
