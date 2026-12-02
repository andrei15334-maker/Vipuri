# Cum Publici și Configurezi Invitația pe GitHub + Netlify

Site-ul este deja pregătit complet pentru **Netlify + GitHub**: atât partea vizuală (`dist/`), cât și serverul API (`netlify/functions/api.mjs`) și baza de date persistentă.

---

## 1. Cum încarci sau actualizezi fișierele pe GitHub

Ori de câte ori faci o modificare în folderul `Invitatie-Andreea-si-Andrei` de pe Desktop, o urci pe GitHub astfel:

### Metoda A — Din terminal (Git Bash / PowerShell în folderul proiectului)
1. Deschide folderul `C:\Users\andre\Desktop\Invitatie-Andreea-si-Andrei`.
2. Dacă este prima dată când legi folderul de repository-ul tău GitHub:
   ```bash
   git init
   git add .
   git commit -m "Versiune completa invitatie Andreea si Andrei"
   git branch -M main
   git remote add origin https://github.com/UTILIZATORUL_TAU/NUME_REPO.git
   git push -u origin main
   ```
3. Dacă repository-ul este deja legat și doar urci actualizările noi:
   ```bash
   git add .
   git commit -m "Actualizare Netlify API, ore eveniment si fix telefon"
   git push
   ```

*(Alternativ, dacă folosești **GitHub Desktop**: deschizi folderul proiectului -> scrii un titlu jos la `Summary` -> apeși **Commit to main** -> apeși **Push origin**.)*

---

## 2. Cum configurezi pe Netlify (Netlify.com)

Imediat după ce faci `git push`, Netlify va detecta automat fișierele `netlify.toml` și `netlify/functions/api.mjs`.

1. Intră pe [app.netlify.com](https://app.netlify.com) și deschide site-ul tău (`andreeaandreicununie`).
2. Verifică la **Site configuration -> Build & deploy -> Build settings**:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions` *(câmpul este citit automat și din `netlify.toml`)*
3. **Important — Setează parola mirilor în Environment Variables:**
   Mergi la **Site configuration -> Environment variables -> Add a variable** și adaugă următoarele 3 variabile (bifează **All scopes** / **Functions** + **Builds**):
   - `ADMIN_USERNAME` = `andreea.andrei`
   - `ADMIN_PASSWORD` = parola ta sigură (de ex. `Cununie2027!`)
   - `JWT_SECRET` = un text lung și secret de minim 32 de caractere (de ex. `andreea-si-andrei-secret-cheie-29-mai-2027-secure`)
4. Mergi la **Deploys -> Trigger deploy -> Clear cache and deploy site** pentru ca noul build cu `netlify/functions/api.mjs` să devină activ imediat!

---

## 3. Cum funcționează baza de date pe Netlify

- **Automat, fără cont extern (Netlify Blobs Strong Consistency):** `netlify/functions/api.mjs` folosește automat stocarea persistentă securizată **Netlify Blobs**, astfel încât **toate confirmările RSVP și vizitatorii funcționează din prima secundă**, fără erori `404` și fără nicio configurare complicată.
- *(Opțional)* Dacă dorești vreodată și o bază de date Postgres separată (ex. **Neon.tech** gratuit), pur și simplu adaugi variabila `DATABASE_URL` în **Netlify Environment variables**, iar aplicația va folosi automat Postgres.

---

## 4. Sfaturi importante înainte să trimiți link-ul pe WhatsApp

- Trimite invitaților **link-ul principal de producție**: `https://NUMELE-SITEULUI.netlify.app` (NU link-ul lung de tip `6b0f21b--...netlify.app` care este doar un *Deploy Preview* temporar și afișează eticheta *"Powered by Netlify"* jos).
- Verifică să te autentifici pe butonul **LOGIN** din dreapta sus -> toate răspunsurile de test pot fi șterse din coșul de gunoi din dreptul fiecărui rând din Dashboard înainte să trimiți invitația familiei și prietenilor.
