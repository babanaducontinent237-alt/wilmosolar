@if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env"; Write-Output "Created .env from .env.example" } else { Write-Output ".env already exists" }
