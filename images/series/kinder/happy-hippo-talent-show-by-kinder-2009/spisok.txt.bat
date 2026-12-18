@echo off
chcp 65001 >nul

set "FOLDER=Бегемоты@@@ Шоу талантов @ Happy Hippo Talent Show @ Kinder @ 2009"

ren "%FOLDER%\EXTRA_Тони Вертушка - Toni Turntable = DE143.webp" "tmp_DE122.webp"
ren "%FOLDER%\Бобби Брейкданс - Bobby Breakdance = DE122.webp" "tmp_DE143.webp"

ren "%FOLDER%\tmp_DE122.webp" "Бобби Брейкданс - Bobby Breakdance = DE122.webp"
ren "%FOLDER%\tmp_DE143.webp" "EXTRA_Тони Вертушка - Toni Turntable = DE143.webp"

echo Готово! Имена Бобби Брейкданса (DE122) и Тони Вертушки (DE143) исправлены.
pause
