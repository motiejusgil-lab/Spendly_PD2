# Spendly PD2

Asmeninių pajamų ir išlaidų apskaitos programa. Autoriai: Augustas Sakalauskas ir Motiejus Gilys.

## Paleidimas

Reikia Node.js 24.x ir npm. Atidarykite PowerShell šios saugyklos aplanke:

```powershell
cd ".\spendly pd2.3"
npm.cmd ci
npm.cmd run db:init
npm.cmd run db:seed
npm.cmd start
```

Naršyklėje atidarykite http://127.0.0.1:3005/. `db:seed` vykdomas pirmą kartą, kai duomenų bazė tuščia. Vėliau pakanka `npm.cmd start`. macOS ir Linux naudokite `npm` vietoje `npm.cmd`.

Demonstracinis naudotojas: `demo@spendly.test`, slaptažodis `SpendlyDemo123!`. Administratorius: `admin@spendly.test`, slaptažodis `SpendlyAdmin123!`. Šios paskyros skirtos vietinei demonstracijai.

## Struktūra ir dokumentacija

- [spendly pd2.3](spendly%20pd2.3/) - galutinė programa: client, server, database ir tests.
- [Programos README](spendly%20pd2.3/README.md) - komanda, funkcijos, paskyros, konfigūracija, apribojimai, šaltiniai ir DI naudojimas.
- [Problema ir naudotojai](docs/tyrimas.md).
- [Projektavimas ir ER modelis](docs/projektavimas.md).
- [Galutinės versijos automatinė patikra](docs/patikra.md).

## Testavimas

Programos aplanke paleiskite `npm.cmd test`. Testai naudoja atskirą laikiną duomenų bazę.
