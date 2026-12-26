# PhoneShop — Backend

API Express pour la gestion d'une boutique de téléphonie (stock, ventes, réparations, clients, fournisseurs, achats, dépenses, factures, statistiques).

## Prérequis

- Node.js
- MongoDB en cours d'exécution sur `mongodb://127.0.0.1:27017`

## Démarrage

```bash
cd backend
npm install
npm run dev
```

L'API écoute sur `http://localhost:4000`.
La base utilisée est `phoneshop`.

## Scripts

- `npm run dev` : serveur avec rechargement
- `npm start` : serveur
- Le démarrage ne supprime aucune donnée et n’ajoute aucun catalogue de démonstration
- `npm run set-admin-password` : met à jour le mot de passe administrateur depuis `ADMIN_PASSWORD`
- `npm run add-store` : crée un point de vente et son administrateur depuis le `.env`
- `npm run attach-store-data` : rattache les documents sans boutique au store actuel
- `npm run create-superadmin` : crée le super administrateur une seule fois depuis le `.env`
- `npm test` : vérifie l’isolation des boutiques et les droits super administrateur

## Principales routes

- `POST /api/auth/login`
- `GET /api/dashboard/stats`
- `GET /api/products`, `/api/stock`, `/api/sales`, `/api/repairs`
- `GET /api/clients`, `/api/suppliers`, `/api/purchases`, `/api/expenses`
- `GET /api/invoices`, `/api/notifications`, `/api/search?q=`
- `GET /api/reports/summary`, `/api/settings`

Toutes les routes sauf `/api/health` et `/api/auth/login` demandent `Authorization: Bearer <token>`.
