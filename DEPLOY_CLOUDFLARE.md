# Publicare Gratuită pe Cloudflare Pages + GitHub (cu Bază de Date Reală Cloudflare D1)

Acest proiect este gata configurat atât pentru rulare locală (`server/local-server.mjs` + SQLite), cât și pentru publicare gratuită pe **Cloudflare Pages** conectat la **GitHub** (`functions/api/[[path]].js` + **Cloudflare D1**).

De ce Cloudflare D1? Spre deosebire de alte servicii gratuite care adorm baza de date după 7 zile de inactivitate, **Cloudflare Pages + D1 rămâne activ 24/7 gratuit**, este rapid pe telefon în România și nu pierde niciun răspuns RSVP.

---

## Pasul 1: Încarcă proiectul pe GitHub
1. Creează un repository nou (privat sau public) pe [GitHub](https://github.com/new), de exemplu `invitatie-andreea-andrei`.
2. Încarcă toate fișierele din acest folder (`.gitignore` este deja configurat să ignore `.env`, `node_modules` și baza de date locală `data/`).
   ```bash
   git init
   git add .
   git commit -m "Invitatie digitala Andreea si Andrei"
   git branch -M main
   git remote add origin https://github.com/UTILIZATORUL_TAU/invitatie-andreea-andrei.git
   git push -u origin main
   ```

---

## Pasul 2: Creează Baza de Date în Cloudflare D1
1. Intră în [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Storage & Databases** -> **D1 SQL Database**.
2. Apasă **Create** și denumește baza de date: `invitatie-andreea-si-andrei-db`.
3. (Opțional) Din tab-ul **Console**, poți rula conținutul din `schema.sql` — sau îl va crea aplicația automat la prima accesare!

---

## Pasul 3: Conectează GitHub la Cloudflare Pages
1. În Cloudflare Dashboard mergi la **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Selectează repository-ul `invitatie-andreea-andrei`.
3. Setări de build:
   - **Framework preset**: `Vite` (sau `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Apasă **Save and Deploy**.

---

## Pasul 4: Leagă Baza de Date (D1) și Setează Parolele Mirilor
După primul deploy, intră în proiectul tău din Cloudflare Pages -> **Settings**:

1. **Bindings** (`Functions` -> `D1 database bindings` -> `Add`):
   - **Variable name**: `DB`
   - **D1 database**: selectează `invitatie-andreea-si-andrei-db`
   - Salvează atât pentru **Production**, cât și pentru **Preview**.

2. **Environment Variables & Secrets** (`Variables and Secrets` -> `Add`):
   - `ADMIN_USERNAME` = `andreea.andrei` (sau utilizatorul dorit)
   - `ADMIN_PASSWORD` = parola ta sigură (Encrypt / Secret!)
   - `JWT_SECRET` = un text lung și aleatoriu de minim 32 de caractere (Encrypt / Secret!)

3. Mergi la **Deployments** -> **Retry deployment** pentru ca setările noi să intre în vigoare.

---

## Gata!
Vei primi un link public gratuit de forma `https://invitatie-andreea-si-andrei.pages.dev` (sau propriul domeniu `.ro` dacă dorești), pe care îl poți trimite direct invitaților pe **WhatsApp** (inclusiv cu poză de previzualizare automată!).
