@echo off
cd /d "%~dp0"
echo [TORA SHIELD] Restoring Sovereign Architect Identity (ouldramdanet@gmail.com)...
node ".\node_modules\tsx\dist\cli.mjs" "scripts\lock_owner_account.mjs" --restore
echo.
pause
