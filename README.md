# 🔥 BurnIt – sledenje teku, hoji in napredku

BurnIt je sistem za beleženje vadb: **mobilna aplikacija** zajema GPS pot, korake, tempo in kalorije, **spletna nadzorna plošča** prikazuje statistiko, zemljevide in napredek, prijava v splet pa je zaščitena z **Face ID (2FA)** na telefonu.

Projekt povezuje predmete **SA** (Docker, infrastruktura), **RAIN** (spletna aplikacija + API), **NPO** (mobilna aplikacija, MQTT, senzorji), **ORV** (prepoznava obraza) in **PIPR** (vzporedna obdelava vadb, glej [PIPR/README.md](PIPR/README.md)).

Ekipa: **Ela Škalič** ([@eskally](https://github.com/eskally)) · **Katja Slekovec** ([@KatjaGHub](https://github.com/KatjaGHub))

---

## Arhitektura

```
 Mobilna aplikacija (Expo)                       Spletna aplikacija (React + Vite)
 ├─ GPS / koraki / kalorije                       ├─ nadzorna plošča, grafi, zemljevidi
 ├─ Face ID: vpis + potrditev prijave             └─ prijava → čakanje na potrditev z obrazom
 │        │ HTTP                │ MQTT (WebSocket)            │ HTTP
 ▼        ▼                     ▼                             ▼
 Backend API (Node/Express) ◀── mqtt-listener ◀── Mosquitto   │
 ├─ uporabniki, vadbe, statistika, 2FA seje  ◀───────────────┘
 ├─ MongoDB
 └─ ORV Face ID API (Python/Flask + OpenCV YuNet + SFace)
```

| Storitev | Mapa | Vrata |
|---|---|---|
| Backend API | `RAIN/backend` | 5001 |
| Spletna aplikacija | `RAIN/frontend` | 3000 |
| Face ID API | `ORV/FaceRecognitionAPI` | 5003 |
| MQTT broker | `mosquitto` | 1883 / 8083 (WS) |
| MQTT poslušalec | `mqtt-listener` | – |
| Mobilna aplikacija | `NPO/BurnItMobileApp` | Expo |

## Zagon

1. `cp .env.example .env` in nastavi `JWT_SECRET` ter `LOCAL_IP` (IP računalnika v Wi-Fi omrežju).
2. `./run.sh` – zažene vse Docker storitve in Expo. QR kodo skeniraj z aplikacijo **Expo Go** (SDK 58).

Ročno:

```bash
docker compose up -d --build
cd NPO/BurnItMobileApp && npm install && npx expo start
```

Demo podatki za nadzorno ploščo (za obstoječega uporabnika):

```bash
docker compose exec backend node scripts/seed-demo.js tvoj@email.si 60
```

## Face ID (2FA) – kako deluje

Stari model je bil klasifikator, ki je poznal samo dve vnaprej naučeni osebi. Nova različica uporablja **vektorje značilk obraza**, zato se lahko vsak uporabnik registrira sam:

1. **Vpis (mobilna aplikacija):** po registraciji aplikacija zajame 5 posnetkov (naravnost, levo, desno, gor, naravnost). Vsak posnetek se sproti preveri (zaznan obraz, ostrina, svetloba, položaj glave). ORV API (YuNet + SFace) izračuna 128-dim vektorje, backend jih shrani v MongoDB. **Slike se ne shranjujejo.**
2. **Prijava v splet:** geslo → backend ustvari 2FA sejo (velja 2 min) – brskalnik še **ne dobi žetona**.
3. **Potrditev na telefonu:** v aplikaciji se prikaže pasica »Potrdi prijavo« (ali push obvestilo). Telefon zajame 2 posnetka: naravnost + obrnjena glava (**preverjanje živosti** – fotografija ne zadošča).
4. ORV primerja vektorje (kosinusna podobnost, prag 0.55). Ob uspehu brskalnik **enkrat** prejme JWT. Po 5 neuspelih poskusih se seja zavrne; uporabnik lahko prijavo tudi sam zavrne (»To nisem jaz«).

Prag je bil določen s testi na slikah v `ORV/FaceRecognitionAPI/data`: ista oseba 0.72–0.92, druga oseba največ 0.46.

Stari klasifikacijski model in skripte so v `ORV/FaceRecognitionAPI/legacy/`.

## Glavne izboljšave (v2)

- **Spletna aplikacija:** temna »športna« tema, stranska navigacija, KPI kartice s trendi, obroči ciljev, grafi aktivnosti, toplotni zemljevid aktivnih dni, osebni rekordi, podrobnosti vadbe s tempom po kilometrih, hitrostjo in višinskim profilom, urejanje ciljev in profila. Migracija s Create React App na **Vite**.
- **Mobilna aplikacija:** nadgradnja na **Expo SDK 58**, temen dizajn fitnes aplikacije, spodnja navigacija z gumbom »Start«, domači zaslon z obroči ciljev, snemanje vadbe z zemljevidom v živo (tek, hoja, pohod, kolo), filtriranje GPS šuma, kalorije po MET formuli glede na težo, povzetek z odseki, zgodovina po mesecih, profil s cilji, varno shranjevanje žetona (Keychain/Keystore), čakalna vrsta za vadbe brez povezave.
- **Backend:** varen 2FA tok (žeton šele po potrditvi), Face ID endpointi, statistika (`/api/workouts/stats`), brisanje in podrobnosti vadb, profil in cilji, omejitev poskusov prijave, idempotentno shranjevanje vadb (`clientId` – HTTP in MQTT ne ustvarita dvojnikov), testi (`npm test`).
- **MQTT poslušalec:** popravljena vrata backenda, ponovni poskusi, paho-mqtt 2.

## Opombe za razvoj

- Mobilna aplikacija bere `LOCAL_IP` iz `NPO/BurnItMobileApp/.env` (`run.sh` ga kopira iz korena).
- Stari mapi `ios/` in `android/` (SDK 53) sta premaknjeni v `NPO/BurnItMobileApp/.native-backup-sdk53/`. Za lastno gradnjo: `npx expo prebuild --clean`.
- Za Android gradnjo (ne Expo Go) zemljevid potrebuje Google Maps API ključ.
- Backend testi potrebujejo lokalni MongoDB: `cd RAIN/backend && npm test`.
