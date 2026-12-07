# Spendly PD2

„Spendly“ yra asmeninių pajamų ir išlaidų apskaitos programa. Joje galima registruoti operacijas eurais, suskirstyti jas pagal kategorijas ir peržiūrėti pasirinkto laikotarpio pajamas, išlaidas bei likutį.

## Komanda

- **Augustas Sakalauskas** atliko didžiąją dalį naudotojo sąsajos darbo ir projekto pradžioje prisidėjo prie serverio dalies.
- **Motiejus Gilys** daugiausia dirbo prie serverio dalies ir prisidėjo prie kai kurių sąsajos dalių.
- Komandos kontaktas – <augustas.sakalauskas@knf.stud.vu.lt>.

## Reikalavimai

- „Node.js“ 24.x arba 22.23.5 ir naujesnė 22.x versija su „npm“. Projektas patikrintas naudojant „Node.js“ 24.22.3.
- Serveris naudoja „Express“ 5.3.0 ir `express-session` 1.19.0. SQLite atidaroma per integruotą `node:sqlite` modulį.
- Sąsaja parašyta su HTML, CSS ir „JavaScript“. Ją naršyklei pateikia tas pats serveris.

## Paleidimas

Išskleiskite ZIP archyvą. Atidarykite „PowerShell“ aplanke `spendly pd2.3`, kuriame yra `package.json`, ir paleiskite:

```powershell
npm.cmd ci
npm.cmd run db:init
npm.cmd run db:seed
npm.cmd start
```

`db:seed` vykdykite tik pirmą kartą, kai duomenų bazė tuščia. Vėliau programą paleisite su `npm.cmd start`. „macOS“ ir „Linux“ komandose naudokite `npm` vietoje `npm.cmd`.

Naršyklėje atidarykite [http://127.0.0.1:3005/](http://127.0.0.1:3005/). Serverio langą palikite atidarytą. Jam sustabdyti paspauskite `Ctrl+C`.

### Konfigūracija

Pagal numatytuosius nustatymus serveris klausosi adresu `127.0.0.1`, prievadu `3005`, o duomenų bazė kuriama faile `var/spendly-pd2.sqlite`. Norėdami pakeisti prievadą arba duomenų aplanką, nusikopijuokite [.env.example](.env.example) į `.env` ir nustatykite `PORT` arba `DATA_DIR`. Pakeitę prievadą atnaujinkite ir adresą naršyklėje.

## Demonstracinės paskyros

Šios paskyros sukuriamos paleidus `db:seed` ir skirtos vietinei demonstracijai.

| Prieiga | El. paštas | Slaptažodis |
| --- | --- | --- |
| Naudotojas | `demo@spendly.test` | `SpendlyDemo123!` |
| Administratorius | `admin@spendly.test` | `SpendlyAdmin123!` |
| Kitas naudotojas | `kitas@spendly.test` | `SpendlyDemo123!` |

Naudotojas gali kurti, peržiūrėti, redaguoti ir šalinti savo operacijas. Administratorius papildomai valdo bendras kategorijas ir gali tvarkyti visų naudotojų operacijas. Kito naudotojo paskyra skirta operacijų atskyrimo patikrai.

### Ką išbandyti

1. Prisijunkite demonstracine naudotojo paskyra ir pridėkite 3,50 € išlaidą kategorijoje „Maistas“.
2. Operacijos detalių lange pakeiskite sumą. Ataskaitos puslapyje atsirinkite įrašą pagal pavadinimą, kategoriją arba datą.
3. Patikrinkite sumas, atsisiųskite CSV arba atverkite spausdinimo rodinį. Operacijos detalių lange galite patvirtinti jos pašalinimą.

## Testavimas ir projekto struktūra

```powershell
npm.cmd test
```

Komanda paleidžia API kliento ir serverio integracijos testus. Integracijos testai naudoja laikiną SQLite duomenų bazę.

- [`client/`](client/) – puslapiai, sąsajos moduliai ir stiliai.
- [`server/`](server/) – API, sesijos, prieigos tikrinimas ir duomenų užklausos.
- [`database/`](database/) – SQLite schema ir demonstracinių duomenų skriptai.
- [`tests/`](tests/) – automatiniai testai.

## Apribojimai ir šaltiniai

Programa skirta vietiniam paleidimui. Sesijos saugomos serverio atmintyje, todėl perkrovus serverį reikia prisijungti iš naujo. Operacijų įrašai išlieka SQLite faile. Programa apskaito tik EUR ir neturi slaptažodžio atkūrimo funkcijos. Filtruojami sąrašai pateikiami viename puslapyje.

- „Express“ ir `express-session` naudojami pagal MIT licenciją. Visos diegimo priklausomybės ir jų versijos nurodytos [`package-lock.json`](package-lock.json). [„Express“ dokumentacija](https://expressjs.com/), [`express-session` dokumentacija](https://expressjs.com/en/resources/middleware/session/).
- Sąsajos vizualinis įkvėpimas – [„Monarch Money“](https://www.monarch.com/).

## DI naudojimas

Rengiant projektą naudotos OpenAI Codex ir ChatGPT priemonės. Codex naudotas backend kodui generuoti ir taisyti, derinti su frontend, aiškinti sprendimus, kurti ir vykdyti testus. ChatGPT pagalba naudota rengiant frontend. DI taip pat naudotas ataskaitos teksto juodraščiui, diagramoms ir kalbos redagavimui. Už galutinį kodą, tekstą ir jų paaiškinimą atsako darbo autoriai. Naudotų modelių versijos, datos ir užklausų bei atsakymų žurnalas pateikiami atskirai.
