# Moj budžet – praćenje prihoda i rashoda

Web aplikacija za vođenje ličnog budžeta, izrađena kao 3. seminarski rad iz Softverskog inženjerstva
(4. razred gimnazije, IT smjer).

Korisnik se prijavljuje **Google računom (Firebase Authentication)**, a svoje prihode i rashode sprema u
**Cloud Firestore**. Svaki korisnik vidi isključivo vlastite podatke.

## Funkcionalnosti
- Prijava putem Googlea i odjava (Sign out)
- Prikaz imena, emaila i fotografije prijavljenog korisnika
- Dodavanje prihoda i rashoda (opis, iznos, datum, kategorija)
- Automatski izračun ukupnih prihoda, rashoda i stanja
- Brisanje transakcija i filtriranje (sve / prihodi / rashodi)
- Zaštićeni dio aplikacije vidljiv samo nakon prijave
- Responzivan dizajn (mobitel i računar)

## Tehnologije
HTML5, CSS3, vanilla JavaScript (ES moduli), Firebase Authentication, Cloud Firestore, Firebase Hosting.

## Pokretanje
1. Na [Firebase konzoli](https://console.firebase.google.com) napravi projekt i dodaj **Web app**.
2. **Authentication → Sign-in method** → omogući **Google**.
3. **Authentication → Settings → Authorized domains** → dodaj `localhost` (i `tvojusername.github.io` ako koristiš GitHub Pages).
4. **Firestore Database** → Create database, pa u kartici **Rules** zalijepi:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/transactions/{txId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```
5. Svoje podatke iz Firebase konzole upiši u `firebase-config.js`.
6. Pokreni lokalni server (ES moduli ne rade preko `file://`):
   ```
   npx serve .
   ```
   ili `python -m http.server 8000`, pa otvori `http://localhost:8000`.

## Objava (Firebase Hosting)
```
npm install -g firebase-tools
firebase login
firebase init hosting     # public directory: . (ili ova mapa), single-page app: No
firebase deploy
```

## Live verzija
`https://ishodi-hamza.web.app` *(provjeri da je link aktivan nakon `firebase deploy`)*

## Struktura
```
index.html           – struktura stranice
style.css            – izgled i responzivnost
app.js               – prijava, Firestore, prikaz
firebase-config.js   – Firebase postavke
```

Autor: *Hamza Bejtic*
