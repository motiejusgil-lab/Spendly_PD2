# Galutinės versijos automatinė patikra

2026-12-07 patikrinta šioje saugykloje pateikiama `spendly pd2.3` versija. Naudota Node.js 24.23.0. Kopija paruošta atskirame aplanke, priklausomybės įdiegtos pagal `package-lock.json`.

| Patikra | Rezultatas |
| --- | --- |
| `npm ci` | Priklausomybės įdiegtos |
| `npm run db:init` | Duomenų bazės schema sukurta |
| `npm run db:seed` | Demonstraciniai duomenys sukurti |
| `npm run db:demo` | Demonstracinio naudotojo įrašai perskaityti |
| `npm test` | 17 testų sėkmingi, 0 nesėkmingų |

Testai apima API kliento CSRF žetonus, registraciją, sesijas, prisijungimą ir atsijungimą, operacijų ir kategorijų CRUD, vaidmenis ir nuosavybę, įvesties tikrinimą, filtrus, sumas, CSV, duomenų išlikimą perkrovus serverį, statinių failų pateikimą, saugumo antraštes ir prisijungimo užklausų dažnio ribojimą. Testų duomenys kuriami laikinoje duomenų bazėje.

Ši patikra apima automatinius testus. Rankinis vaizdo, naršyklių, klaviatūros ir 200 % mastelio tikrinimas čia nepatvirtinamas.
