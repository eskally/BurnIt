# 🔥 BurnIt - Najin Projektni Workout Tracker 🔥

👋 Dobrodošli v repozitoriju za najin projekt pri študiju računalništva v 2. semestru. Gradiva mobilno aplikacijo za sledenje teka in hoje 🏃‍♀️💨, skupaj s spletno stranjo za pregled statistike in zemljevidov 🗺️. 
Za varnost bova dodali še dvofaktorsko avtentikacijo (2FA) s prepoznavo obraza! 👤🔐

Ta projekt povezuje znanje iz štirih predmetov:
*   **SA** (Sistemska administracija)
*   **RAIN** (Razvoj aplikacij za internet)
*   **NPO** (Namenska programska oprema)
*   **ORV** (Osnove računalniškega vida)

## 📂 Struktura Projekta

Da bo vse lepo organizirano, sva projekt razdelili v mape po predmetih:

*   `/SA/`: Vse povezano z infrastrukturo, Dockerjem, CI/CD, tem poročilom in vodenjem projekta (Jira). 🐳⚙️📝
*   `/RAIN/`: Koda za spletno aplikacijo - backend (Node.js/Express) in frontend (React). 💻🌐📊
*   `/NPO/`: Koda za mobilno aplikacijo (React Native/Expo) in vse povezano z MQTT. 📱🛰️📨
*   `/ORV/`: Koda za API za prepoznavo obraza (Python/Flask) in delo z modeli/podatki. 🐍👁️‍🗨️🧠
*   `/docs/`: Dodatna dokumentacija, slike, diagrami. 📄🖼️

## ✨ Glavne Funkcionalnosti

Kaj bo aplikacija znala?

*   📱 **Mobilno Sledenje:** Beleženje GPS poti, štetje korakov, izračun razdalje in kalorij za tek/hojo.
*   📊 **Spletni Pregled:** Prikaz seznama vadb, podrobna statistika, interaktivni zemljevid poti (OpenStreetMap) in osnovni grafi.
*   🔐 **Varna Prijava:** 2FA z geslom in prepoznavo obraza preko mobilne aplikacije za dostop do spletnega pregleda.
*   📨 **Prenos Podatkov:** Uporaba MQTT za pošiljanje podatkov iz mobilne aplikacije na backend.

## 🛠️ Tehnologije, ki jih uporabljava

*   **Mobilna:** React Native (z Expo)
*   **Spletni Frontend:** React
*   **Backend API:** Node.js z Express.js
*   **Prepoznava Obraza API:** Python s Flaskom, OpenCV
*   **Baza Podatkov:** MongoDB (z Mongoose)
*   **Sporočila:** Mosquitto MQTT Broker
*   **Infrastruktura:** Docker, Docker Compose, GitHub Actions (CI/CD)
*   **Ostalo:** Git, GitHub, Jira, VS Code

## 👯‍♀️ Najina Ekipa

*   **Ela Škalič** ([@eskally](https://github.com/eskally))
*   **Katja Slekovec** ([@KatjaGHub](https://github.com/KatjaGHub))

## 🎓 Kontekst Predmetov

*   **SA:** Docker, CI/CD, Git, Jira, dokumentacija, varnostni vidiki.
*   **RAIN:** Spletna aplikacija (Node.js/Express backend + React frontend), API, baza MongoDB.
*   **NPO:** Mobilna aplikacija (React Native/Expo), MQTT, senzorji.
*   **ORV:** API za prepoznavo obraza (Python/Flask), uporaba modela, 2FA logika.
