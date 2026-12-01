@echo off
title Invitatie Digitala - Andreea & Andrei
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Se construieste site-ul pentru prima pornire...
  call npm run build
)
echo.
echo Pornire server local pe http://localhost:3000 ...
echo Apasa CTRL+C pentru oprire.
echo.
node server/local-server.mjs
pause
