# Svetainės struktūra ir projektavimo planas

```mermaid
flowchart TD
  Start["Vieša pradžia"] --> Register["Registracija"]
  Start --> Login["Prisijungimas"]
  Register --> Login
  Login --> Dashboard["Apžvalga · prisijungusiems"]
  Dashboard --> Transactions["Operacijų sąrašas ir filtrai"]
  Transactions --> Form["Nauja operacija"]
  Transactions --> Detail["Detalės"]
  Detail --> Edit["Redagavimas"]
  Detail --> Delete["Šalinimo patvirtinimas"]
  Dashboard --> Reports["Ataskaita · spausdinimas ir CSV"]
  Dashboard --> Categories["Kategorijos · administratorius"]
```

## Pagrindiniai karkasai

```text
APŽVALGA                         OPERACIJOS FORMA
[Navigacija] [Naudotojas]       [Grįžti] [Operacijos informacija]
[Likutis] [Pajamos] [Išlaidos]   [Tipas] [Kategorija]
[Nauja operacija]               [Pavadinimas] [Suma]
[Naujausių operacijų lentelė]    [Data] [Pastabos]
                                 [Išsaugoti] [Atšaukti]

MOBILUS RODINYS
[Meniu] [Tema] [Naudotojas]
[Pavadinimas]
[Pagrindinis veiksmas]
[Vieno stulpelio forma arba kortelės]
[Atskirai slenkanti duomenų lentelė]
```

## ER modelis

```mermaid
erDiagram
  USERS ||--o{ TRANSACTIONS : owns
  CATEGORIES ||--o{ TRANSACTIONS : classifies
  USERS {
    integer id PK
    text name
    text email UK
    text password_hash
    text role
    text created_at
  }
  CATEGORIES {
    integer id PK
    text name
    text type
  }
  TRANSACTIONS {
    integer id PK
    integer owner_id FK
    integer category_id FK
    text title
    text description
    integer amount_cents
    text type
    text date
    text created_at
    text updated_at
  }
```

Kategorija ir naudotojas gali turėti nulį ar daugiau operacijų. Operacijai privalomi abu ryšiai. Kategorijos `name` ir `type` pora unikali. Naudojamos kategorijos ištrinti negalima. Operacijos ir kategorijos tipai turi sutapti. Operacijos tipas saugomas kartu su operacija, kad jis būtų tiesiogiai prieinamas suvestinėms ir kad naudojamos kategorijos tipo pakeitimas negalėtų perklasifikuoti istorinių įrašų. Sumos saugomos tiksliais sveikais centais.

## Technologijos ir planas

- Sąsaja. Semantinis HTML, išorinis CSS, JavaScript ES moduliai be papildomos surinkimo grandinės.
- Serveris. Node.js 24 ir Express 5. JSON API toje pačioje kilmėje kaip sąsaja. Sesijos saugomos serverio atmintyje.
- Saugykla. SQLite leidžia išskleidus ZIP vietoje sukurti DB be atskiros duomenų bazės paslaugos.
- Versijavimas. Vietinė „Git“ saugykla ir komandos „GitHub“ saugykla. Etapą fiksuoja patikrinto failų rinkinio įrašas bei žyma.
- Eiga. Pirma įgyvendinamas visas operacijos CRUD, tuomet kategorijų priežiūra, filtravimas ir ataskaitos. Užbaigus tikrinami savininko, administratoriaus ir lankytojo scenarijai.
