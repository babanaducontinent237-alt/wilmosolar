# Deploiement Railway

## 1. Ajouter MySQL

Dans Railway, ajoutez un service **MySQL** au meme projet.

Reliez ensuite le service applicatif au service MySQL via **Variables > Add Reference**.

Railway fournit notamment:

- `MYSQLHOST`
- `MYSQLPORT`
- `MYSQLUSER`
- `MYSQLPASSWORD`
- `MYSQLDATABASE`

Le projet accepte automatiquement ces variables.

## 2. Variables applicatives

Ajoutez dans le service Node:

- `NODE_ENV=production`
- `SESSION_SECRET=<une chaine aleatoire longue>`
- `TELEGRAM_SUPPORT_LINK=https://t.me/wilmosolar_shop`
- `TELEGRAM_CHANNEL_LINK=https://t.me/wilmosolar`

Vous pouvez egalement utiliser explicitement:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Les variables `DB_*` ont priorite sur les variables `MYSQL*`.

## 3. GitHub

Poussez le projet sur GitHub, puis creez dans Railway un nouveau service **GitHub Repo**.

Le fichier `railway.json` configure:

- le demarrage avec `npm run start:railway`
- l'initialisation MySQL au deploiement
- le controle de sante sur `/health`

## 4. Initialiser les comptes

Depuis l'onglet **Deployments > Shell** du service Node, executez:

```bash
npm run setup:accounts
```

Cette commande cree l'administrateur et l'utilisateur de demonstration. Pour la production, changez immediatement le mot de passe administrateur.

## 5. Domaine

Dans les parametres du service applicatif, generez un domaine Railway avec **Generate Domain**.
