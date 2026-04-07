# SAMS — Déploiement

## 1. Supabase — Créer les tables

1. Va sur https://supabase.com/dashboard/project/visrxxqbqcnehwhqmxbq
2. Clique sur **SQL Editor** dans le menu gauche
3. Copie-colle tout le contenu de `supabase_schema.sql`
4. Clique **Run** — toutes les tables et politiques sont créées

## 2. Supabase — Créer le premier utilisateur

1. Dans Supabase : **Authentication > Users > Add user**
2. Remplis email + mot de passe
3. Une fois créé, va dans **Table Editor > profiles**
4. Trouve la ligne correspondante et remplis `full_name` et `specialty`

## 3. Push GitHub

```bash
cd sams
npm install
git init
git add .
git commit -m "Initial SAMS commit"
git remote add origin https://github.com/shadowthedark45-ship-it/SAMS.git
git push -u origin main
```

## 4. Netlify — Variables d'environnement

Dans Netlify > Site > **Site configuration > Environment variables**, ajoute :

| Clé | Valeur |
|-----|--------|
| `VITE_SUPABASE_URL` | `https://visrxxqbqcnehwhqmxbq.supabase.co` |
| `VITE_SUPABASE_ANON` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ...` (ta clé complète) |

## 5. Netlify — Config build

Dans Netlify > **Site configuration > Build & deploy** :

| Champ | Valeur |
|-------|--------|
| Base directory | *(vide)* |
| Build command | `npm run build` |
| Publish directory | `dist` |

Puis clique **Deploy site** (ou re-trigger le deploy).

## 6. C'est en ligne 🎉

URL : https://samsdb.netlify.app

---

## Structure des fichiers

```
sams/
├── src/
│   ├── components/
│   │   ├── Layout.jsx        # Sidebar + navigation
│   │   └── NewPatientModal.jsx
│   ├── pages/
│   │   ├── Login.jsx         # Page de connexion
│   │   ├── Dashboard.jsx     # Tableau de bord
│   │   ├── Patients.jsx      # Liste patients
│   │   ├── PatientDetail.jsx # Fiche patient complète
│   │   ├── Indicators.jsx    # Génération documents PDF
│   │   ├── Documentation.jsx # Base documentaire
│   │   └── Profile.jsx       # Profil praticien
│   ├── lib/
│   │   ├── supabase.js       # Client Supabase
│   │   ├── AppContext.jsx    # Auth + i18n global
│   │   └── pdf.js            # Génération PDF (jsPDF)
│   ├── i18n/
│   │   └── translations.js   # FR + EN
│   ├── App.jsx               # Router
│   ├── main.jsx
│   └── index.css
├── public/
│   └── favicon.svg
├── .env                      # Clés Supabase (ne pas committer)
├── .gitignore
├── netlify.toml
├── vite.config.js
├── package.json
└── supabase_schema.sql       # À exécuter dans Supabase SQL Editor
```
