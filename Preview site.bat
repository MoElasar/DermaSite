@echo off
rem Builds the Derma City site and opens it in your browser. Keep this window open while you look at it.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
node serve.mjs
pause
