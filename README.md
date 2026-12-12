# Personal site: Portfolio · About · Cyber News

Στατικό site για GitHub Pages. Οι ειδήσεις ανανεώνονται αυτόματα κάθε 4 ώρες μέσω GitHub Actions.

## Αρχεία
- `index.html`, `style.css`, `app.js`: η σελίδα
- `scripts/fetch_news.py`: μαζεύει τα RSS feeds και γράφει το `data/news.json`
- `.github/workflows/update-news.yml`: τρέχει το script κάθε 4 ώρες
- `CNAME`: (θα προστεθεί) το domain σου

## Πριν το ανεβάσεις
1. Στο `index.html`, άλλαξε όσα έχουν `TODO` (LinkedIn URL και email).
2. Έλεγξε τις περιγραφές των 3 projects ώστε να ταιριάζουν με ό,τι έχουν πραγματικά τα repos.
3. Όταν αγοράσεις domain, φτιάξε αρχείο `CNAME` με μόνο το domain μέσα (χωρίς https).

## Ανέβασμα στο GitHub
1. Φτιάξε νέο **public** repo, π.χ. `TasoGiann.github.io`.
2. Ανέβασε όλα τα αρχεία, μαζί με τον φάκελο `.github`.
3. Settings → Pages → Source: **Deploy from a branch** → `main` / root.
4. Settings → Actions → General → Workflow permissions: **Read and write**.
5. Actions → *Update cyber news* → **Run workflow** για την πρώτη ενημέρωση.

## Domain (π.χ. από το Papaki)
Στο DNS του domain πρόσθεσε:

| Type  | Host | Value                |
|-------|------|----------------------|
| A     | @    | 185.199.108.153      |
| A     | @    | 185.199.109.153      |
| A     | @    | 185.199.110.153      |
| A     | @    | 185.199.111.153      |
| CNAME | www  | TasoGiann.github.io  |

Μετά πήγαινε Settings → Pages → Custom domain, γράψε το domain και, μόλις ενεργοποιηθεί, τσέκαρε **Enforce HTTPS**. Το DNS θέλει από λίγα λεπτά μέχρι μερικές ώρες.

## Αλλαγή πηγών ειδήσεων
Στο `scripts/fetch_news.py`, πρόσθεσε ή αφαίρεσε γραμμές στη λίστα `FEEDS`.
