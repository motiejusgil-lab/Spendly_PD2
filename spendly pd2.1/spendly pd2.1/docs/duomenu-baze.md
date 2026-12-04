# Duomenų bazė ir pirmas darbo scenarijus

`database/schema.sql` sukuria `users`, `categories` ir `transactions`. Operacijos savininką ir kategoriją nurodo privalomi išoriniai raktai. SQLite atidarant įjungiamas `PRAGMA foreign_keys = ON`. Pavyzdžiai ir demonstracinės paskyros pridedami vienoje DB transakcijoje.

1. Naršyklė po prisijungimo gauna sesijos slapuką. Programa užklausia kategorijų ir pateikia jų pavadinimus.
2. Prieš pateikdama formą naršyklė pasiima CSRF žetoną. Ji siunčia pavadinimą, pastabą, tipą, kategoriją, datą ir sumą centais.
3. Serveris tikrina įvestį, kategorijos atitiktį, o savininką nustato iš sesijos. Įrašą sukuria parametrizuotas `INSERT`.
4. Sąsaja per įrašo adreso peržiūrą perskaito ką tik išsaugotus duomenis. Galima pakeisti sumą ir pašalinti įrašą po patvirtinimo.

Svečias gauna 401. Paprastas naudotojas gali matyti ir keisti savo operacijas. Administratoriui prieinami ir kitų paskyrų demonstraciniai įrašai. Šiame etape kategorijų sąrašas naudojamas operacijų formoms.
