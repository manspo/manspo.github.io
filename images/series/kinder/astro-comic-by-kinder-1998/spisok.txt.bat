@echo off
chcp 65001 >nul

if exist "Паста Пулли - Pasta Pulli.webp" ren "Паста Пулли - Pasta Pulli.webp" "Унчи Нет - Unci Net.webp"
if exist "Айк Айсхокки - Ike Icehockey.webp" ren "Айк Айсхокки - Ike Icehockey.webp" "Робо Гольф - Robo Golf.webp"
if exist "Трейси Техномикс - Tracy Technomix.webp" ren "Трейси Техномикс - Tracy Technomix.webp" "Сиди Ско - Cidi' Sko.webp"
if exist "Каин Копирайт - Kain Kopyreit.webp" ren "Каин Копирайт - Kain Kopyreit.webp" "Май Копи - My Copy.webp"
if exist "Крис Колумбус - Kris Kolumbus.webp" ren "Крис Колумбус - Kris Kolumbus.webp" "Ски Уотер - Ski Water.webp"
if exist "Джина Галаксина и Кирки Киссми - Gina Galaxina and Kirky Kissme @ Gina Galaxina + Kirky Kissme.webp" ren "Джина Галаксина и Кирки Киссми - Gina Galaxina and Kirky Kissme @ Gina Galaxina + Kirky Kissme.webp" "Галаксина и Альф Грин - Galaxina and Alf Green @ Galaxina + Alf Green.webp"
if exist "Майк Мишн - Mike Mission.webp" ren "Майк Мишн - Mike Mission.webp" "Спейс Пост - Space Post.webp"
if exist "Косма Колор - Cosma Color.webp" ren "Косма Колор - Cosma Color.webp" "Венерелла - Venerella.webp"
if exist "Турбочерепашка и Бенни Бимер - Turboturtle and Benny Beamer @ Turboturtle + Benny Beamer.webp" ren "Турбочерепашка и Бенни Бимер - Turboturtle and Benny Beamer @ Turboturtle + Benny Beamer.webp" "Тарта Риденс и Космонелло - Tarta Ridens and Kosmonello @ Tarta Ridens + Kosmonello.webp"
if exist "Лаки Локфогель - Lucky Lockvogel.webp" ren "Лаки Локфогель - Lucky Lockvogel.webp" "Тик и Токко - Tic and Tokko @ Tic & Tokko.webp"

cd ..
if exist "Лунатики @@ Супер Спейсис @ Super Spacys @ Kinder @ 2001 — копия" (
    ren "Лунатики @@ Супер Спейсис @ Super Spacys @ Kinder @ 2001 — копия" "Лунатики @@ Инопланетяне @ Extraterrestri Stralunati @ Kinder @ 1998"
)

echo Готово!
pause
