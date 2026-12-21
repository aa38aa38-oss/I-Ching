@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在從 GitHub 抓最新版本...
git pull
echo.
echo 完成。按任意鍵關閉視窗。
pause >nul
