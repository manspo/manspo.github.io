@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

if exist "4-i-htt-kinder-1990.webp" ren "4-i-htt-kinder-1990.webp" "4-i-rrr-kinder-1990.webp.tmp"
if exist "7-i-kbb-kinder-1990.webp" ren "7-i-kbb-kinder-1990.webp" "7-i-htt-kinder-1990.webp.tmp"
if exist "8-i-rrr-kinder-1990.webp" ren "8-i-rrr-kinder-1990.webp" "8-i-kbb-kinder-1990.webp.tmp"

if exist "4-i-rrr-kinder-1990.webp.tmp" ren "4-i-rrr-kinder-1990.webp.tmp" "4-i-rrr-kinder-1990.webp"
if exist "7-i-htt-kinder-1990.webp.tmp" ren "7-i-htt-kinder-1990.webp.tmp" "7-i-htt-kinder-1990.webp"
if exist "8-i-kbb-kinder-1990.webp.tmp" ren "8-i-kbb-kinder-1990.webp.tmp" "8-i-kbb-kinder-1990.webp"

echo Готово! Все 9 вкладышей теперь точно соответствуют картинкам.
pause
