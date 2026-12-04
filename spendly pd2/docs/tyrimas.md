# Problema ir naudotojai

Studentams, ranka fiksuojantiems kasdienes išlaidas, sunku vienoje vietoje rasti senus mokėjimus ir suskaičiuoti, kiek pinigų liko šį mėnesį. „Spendly“ skirta studentui ar kitam asmeniniam naudotojui, kuriam užtenka EUR apskaitos ir rankinio operacijų įvedimo. Administratorius prižiūri bendrą kategorijų sąrašą.

## Panašūs sprendimai

- „Money Manager Ex“ operacijoms naudoja pajamų ir išlaidų tipus bei kategorijas. „Spendly“ pritaiko šį grupavimo principą vienos valiutos apskaitai. [„Money Manager Ex“ žinynas](https://moneymanagerex.org/moneymanagerex/en_US/index.html)
- „Actual Budget“ susieja operacijų suvestines su datų intervalu ir grupavimu pagal kategorijas. „Spendly“ pritaiko datų intervalą lentelėje, spausdinamoje ataskaitoje ir CSV. [„Actual Budget“ ataskaitų dokumentacija](https://actualbudget.org/docs/reports/custom-reports/)

## Naudojimo scenarijai

1. **Išlaidų registravimas.** Prisijungęs naudotojas įveda 3,50 € kavos pirkimą, parenka išlaidų kategoriją, atidaro detales ir patikslina sumą. Suma turi būti teigiama, pasirinkta kategorija turi atitikti tipą, o neteisingą įvestį ištaisyti padeda formos pranešimas.
2. **Laikotarpio analizė.** Naudotojas atsirenka konkrečios kategorijos operacijas ir įveda laikotarpį. Peržiūri išlaidų sumą ir atveria spausdinimo peržiūrą. Jei nėra atitikmenų, programoje rodoma aiški tuščia būsena.
3. **Kategorijų priežiūra.** Administratorius prideda naują kategoriją. Jei kategorijos reikia jau išsaugotai operacijai, jos pašalinti negalima.

## Prioritetai ir atsakomybės

| Eilė | Darbas | Patikra |
|---|---|---|
| 1 | Suderinti temą, scenarijus ir darbų apimtį | Dėstytojo patvirtinimas ir du scenarijai |
| 2 | Parengti svetainės schemą, karkasus ir ER modelį | Prototipe pavyksta įvesti pavyzdinę išlaidą |
| 3 | Sukurti DB, sesiją ir operacijų CRUD | Įrašas išlieka perkrovus serverį |
| 4 | Pridėti filtrus, kategorijų CRUD, suvestinę ir eksportą | Sąrašas ir suvestinė naudoja tuos pačius filtrus |
| 5 | Patikrinti prieigą, naršykles ir švarų diegimą | Užpildyta faktinių rezultatų matrica |

Sąsajos, serverio, analizės, testavimo ir dokumentavimo atsakomybes komanda patvirtina pagal savo tikrą darbą. Abu komandos nariai turi mokėti paaiškinti visą scenarijų nuo naršyklės iki SQLite.
