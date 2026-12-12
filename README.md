# WishForTwo

A shared wish list for two: plans, places, reminders and small rewards.

> Personal project (2024). Built to explore a product idea end to end; it's a working prototype, not a production service.

## Features

- Shared wish lists with priorities, comments and collaboration
- Map of places to visit (Leaflet with geosearch)
- Calendar and events
- Reminders and smart reminders with push notifications
- Invitations to join a shared list
- Rewards and achievements
- Biometric sign-in (WebAuthn) and a Capacitor setup for mobile

## Tech stack

React · Firebase (Auth, Firestore, Messaging) · Leaflet · Capacitor

## Getting started

```bash
npm install
cp .env.example .env   # fill in your keys
npm start
```

## Environment variables

- `REACT_APP_FIREBASE_API_KEY`
- `REACT_APP_FIREBASE_APP_ID`
- `REACT_APP_FIREBASE_AUTH_DOMAIN`
- `REACT_APP_FIREBASE_MESSAGING_SENDER_ID`
- `REACT_APP_FIREBASE_PROJECT_ID`
- `REACT_APP_FIREBASE_STORAGE_BUCKET`

## Author

Gonzalo Chiaradia · [GitHub](https://github.com/Gonzachara) · [LinkedIn](https://www.linkedin.com/in/gonzalochiaradia/)
