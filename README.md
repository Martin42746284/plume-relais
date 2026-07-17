# Plume Relais

Application mobile de narration collaborative : les utilisateurs créent une histoire, écrivent des continuations, votent et suivent son évolution en temps réel.

## Stack

- Expo + React Native + TypeScript
- Expo Router pour la navigation par fichiers
- Zustand pour l’état local
- Supabase Auth, PostgreSQL et Realtime
- Animations natives `Animated`
- Notifications locales avec `expo-notifications`
- Partage natif avec l’API `Share` de React Native

## Prérequis

- Node.js 20.19 ou supérieur
- npm
- Un projet Supabase configuré
- Android Studio pour Android ou Xcode 26.4+ pour iOS
- Pour Expo SDK 56 : Android 7+ et iOS 16.4+

> Vérifiez les versions Expo réellement installées avec `npx expo install --check` avant une mise à jour de SDK. Une mise à niveau de SDK doit être faite avec `npx expo install` afin de conserver des versions compatibles.

## Installation

```bash
npm install
```

Créez un fichier `.env` à la racine :

```env
EXPO_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=votre-cle-anon
```

Lancez ensuite l’application :

```bash
npm start
```

Commandes utiles :

```bash
npm run android
npm run ios
npm run web
```

## Organisation

```text
src/
├── app/          # Routes Expo Router et écrans
├── components/   # Composants natifs réutilisables
├── hooks/        # Notifications, realtime, upload et timers
├── store/        # Stores Zustand
├── styles/       # Tokens visuels et styles partagés
└── utils/        # Supabase, export, notifications et validation
```

## Fonctionnalités finalisées

- États de chargement globaux et par écran
- Écrans vides contextualisés avec action de reprise
- Error boundary global avec possibilité de réinitialisation
- Toasts de succès, erreur, avertissement et information
- Animations de fondu, glissement et apparition des listes
- Notifications locales et canal Android par défaut
- Partage de story via la feuille native iOS/Android
- Commentaires, réactions et export de story
- Synchronisation realtime des histoires, tours et contributions

## Validation manuelle

Tester sur un appareil physique ou un émulateur iOS et Android :

- inscription, connexion, déconnexion et reprise de session ;
- création, liste, actualisation et ouverture d’une histoire ;
- états chargement, erreur puis « Réessayer », et liste vide ;
- contribution, vote, timer et mise à jour realtime ;
- commentaire, réaction et partage depuis une story terminée ;
- permission de notifications et affichage d’une notification locale ;
- rotation et petits écrans, sans débordement de texte.

Vérifications automatisées disponibles :

```bash
npx tsc --noEmit
npm run lint
```

Si `npm run lint` échoue sur `eslint/config`, réalignez ESLint et `eslint-config-expo` avec `npx expo install --fix` ou utilisez la version de Node supportée par la version Expo du projet.

## Limites connues

- Les notifications push distantes nécessitent un token Expo sauvegardé côté serveur et un service d’envoi backend.
- La synchronisation des tours utilise encore une vérification périodique.
- Il n’y a pas encore de mode hors ligne ni de pagination des histoires.
