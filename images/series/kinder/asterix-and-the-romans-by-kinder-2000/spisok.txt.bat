@echo off
chcp 65001 >nul

set "FOLDER=Астерикс и Римляне @ Asterix and the Romans @@ Asterix und die Römer @ Kinder @ 2000"
if exist "%FOLDER%\" cd /d "%FOLDER%"

if exist "BPZ = A-Kinder-2000.webp" ren "BPZ = A-Kinder-2000.webp" "tmp_V.webp"
if exist "BPZ = DATB-Kinder-2000.webp" ren "BPZ = DATB-Kinder-2000.webp" "tmp_LMK.webp"
if exist "BPZ = G-Kinder-2000.webp" ren "BPZ = G-Kinder-2000.webp" "tmp_P.webp"
if exist "BPZ = LCL-Kinder-2000.webp" ren "BPZ = LCL-Kinder-2000.webp" "tmp_DATB.webp"
if exist "BPZ = LMK-Kinder-2000.webp" ren "BPZ = LMK-Kinder-2000.webp" "tmp_CNC.webp"
if exist "BPZ = P-Kinder-2000.webp" ren "BPZ = P-Kinder-2000.webp" "tmp_G.webp"
if exist "BPZ = V-Kinder-2000.webp" ren "BPZ = V-Kinder-2000.webp" "tmp_LCL.webp"
if exist "BPZ = CNC-Kinder-2000.webp" ren "BPZ = CNC-Kinder-2000.webp" "tmp_A.webp"

if exist "tmp_V.webp" ren "tmp_V.webp" "BPZ = V-Kinder-2000.webp"
if exist "tmp_LMK.webp" ren "tmp_LMK.webp" "BPZ = LMK-Kinder-2000.webp"
if exist "tmp_P.webp" ren "tmp_P.webp" "BPZ = P-Kinder-2000.webp"
if exist "tmp_DATB.webp" ren "tmp_DATB.webp" "BPZ = DATB-Kinder-2000.webp"
if exist "tmp_CNC.webp" ren "tmp_CNC.webp" "BPZ = CNC-Kinder-2000.webp"
if exist "tmp_G.webp" ren "tmp_G.webp" "BPZ = G-Kinder-2000.webp"
if exist "tmp_LCL.webp" ren "tmp_LCL.webp" "BPZ = LCL-Kinder-2000.webp"
if exist "tmp_A.webp" ren "tmp_A.webp" "BPZ = A-Kinder-2000.webp"
