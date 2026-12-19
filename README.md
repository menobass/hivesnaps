# HiveSnaps 📸

HiveSnaps (Snapie) is the mobile app for short-form posts on the [Hive](https://hive.io) blockchain. Post quick "snaps", write full blog posts, watch Shorts, join live audio rooms and manage your Hive wallet, all from one app. Your posts live on-chain and earn rewards when people vote on them.

Built with React Native, Expo and TypeScript for iOS and Android.

![Version](https://img.shields.io/badge/version-1.5.0-blue.svg)
![Expo](https://img.shields.io/badge/Expo-54-black.svg)
![React Native](https://img.shields.io/badge/React%20Native-0.81-61dafb.svg)
![Hive](https://img.shields.io/badge/Blockchain-Hive-red.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

## 📲 Download

[![Download on the App Store](https://img.shields.io/badge/App%20Store-Download-blue?logo=app-store&logoColor=white)](https://apps.apple.com/us/app/hive-snaps/id6748106413)
[![Get it on Google Play](https://img.shields.io/badge/Google%20Play-Download-green?logo=google-play&logoColor=white)](https://play.google.com/store/apps/details?id=com.menobass.hivesnaps)

## ✨ Features

### Post and read

- **Snaps**: short posts with images, GIFs, video, audio and embeds, published under @peak.snaps
- **Blog posts**: a full composer with title, body, media and custom reward beneficiaries
- **Feeds**: Following, Newest, Trending, Patrons and your own snaps, with an "N new snaps" banner
- **Shorts**: a vertical, swipe-up video feed from the 3Speak / Hive video pool
- **Threads**: nested replies, plus Snap-Cast live mode for busy threads
- **Communities**: browse, join and leave Hive communities
- **Reblogs**, @mention autocomplete, hashtags, spoilers and markdown
- **Translation** of posts into your language
- **Dictation**: speak and have it typed in the composer

### Media

- Photo upload from camera or gallery (HEIC converted automatically), hosted on images.hive.blog with a 3Speak fallback
- Video upload to 3Speak (resumable), plus YouTube, 3Speak, IPFS, Instagram and X/Twitter embeds
- Audio recording and inline playback of 3Speak audio and playlists
- GIF search powered by Giphy
- Full-screen image viewer with zoom

### Votes, rewards and wallet

- Vote with a custom weight and see the value before you vote; tap the count to see who voted
- Pending rewards banner, and what paid-out posts actually earned
- Wallet: send HIVE / HBD, pay or request with QR codes, swap HIVE ⇄ HBD, convert HBD → HIVE, HBD savings, HP delegation and reward claims
- Active key stored separately and only asked for when needed

### Social and live

- **Hangouts**: live audio rooms (LiveKit), shared with 3Speak
- **Snapie Points** and **the Pile**: earn points, buy items and throw them at posts, with a leaderboard
- Profiles with cover image, badges, content profile and curation score, followers / following lists and full profile editing
- Notifications with an activity summary (today, week, month)
- Discovery: hashtags, user search and trending

### Safety and control

- Mute accounts and hashtags, shared blacklists and content filters synced with snapie.io
- Report posts; moderation through the @snapie account (see [docs/moderation.md](docs/moderation.md))
- **Multiple accounts** on one device, switch without logging out
- **App lock** with Face ID, fingerprint or passcode
- Keys kept in the device's secure storage; automatic logout if your key is changed elsewhere
- In-app feedback with an optional screenshot, and a "What's new" changelog

## 🛠 Tech stack

| Area | Tools |
| --- | --- |
| App | React Native 0.81, Expo 54 (dev client), Expo Router, TypeScript, Reanimated |
| Hive | [@hiveio/dhive](https://github.com/openhive-network/dhive), [@ecency/render-helper](https://github.com/ecency/render-helper), [@snapie/content-filter](https://www.npmjs.com/package/@snapie/content-filter) |
| Media | expo-image, react-native-video, expo-av, tus-js-client, 3Speak upload and IPFS |
| Live audio | LiveKit (`@livekit/react-native`), [@snapie/hangouts-core](https://github.com/Mantequilla-Soft/hangouts) |
| Storage | Expo Secure Store (keys), AsyncStorage (cache and settings) |
| Builds | EAS Build (`development`, `preview`, `production` profiles) |

## 🚀 Getting started

You need Node.js, and Xcode (iOS) or Android Studio (Android). The app uses native modules, so it runs in a development build, not Expo Go.

1. **Clone and install**

   ```sh
   git clone https://github.com/Mantequilla-Soft/snapie-mobile.git
   cd snapie-mobile
   npm install
   ```

2. **Set up environment variables**

   ```sh
   cp .env.example .env
   ```

   Then fill in the values. `.env.example` explains each one: 3Speak upload and image keys, IPFS, Giphy, Hangouts / LiveKit, translation, and the `EXPO_PUBLIC_ENABLE_POINTS` flag.

3. **Run it**

   ```sh
   npx expo run:ios      # or: npx expo run:android
   ```

   After the first native build, `npm start` starts the dev server for the installed build.

### Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run ios` / `npm run android` | Build and run the native app |
| `npm test` | Run Jest in watch mode |
| `npm run format` | Format with Prettier |

### Production builds

Store builds use EAS:

```sh
eas build --profile production --platform ios
eas build --profile production --platform android
```

See [docs/IOS_BUILD.md](docs/IOS_BUILD.md) for iOS details.

## 📁 Project structure

```
app/            Screens (Expo Router), components, app-level config
components/     Shared UI components
hooks/          Custom React hooks
services/       Hive, upload, notification and other API services
store/          App state
context/        React context providers
styles/         Screen stylesheets (<Screen>Styles.ts factories)
utils/          Parsing, rendering and helpers
changelog/      "What's new" entries shown in the app
docs/           Feature docs, policies and guides
tests/          Jest tests
```

## 📚 Docs

- [Moderation](docs/moderation.md)
- [Multiple accounts](docs/MULTI_ACCOUNT_USAGE.md)
- [Active keys and security](docs/SECURITY_ACTIVE_KEYS.md)
- [Avatars](docs/avatar-unification.md)
- [Privacy policy](docs/privacy-policy.html) · [Child safety standards](docs/child-safety-standards.html)

## 🤝 Contributing

Issues and pull requests are welcome. Please open an issue first for larger changes, and reference it in your PR.

## 📄 License

MIT. See [LICENSE](LICENSE).

## 🙏 Thanks

- **Hive** for the blockchain
- **PeakD** for the @peak.snaps container
- **3Speak** for video, audio and live infrastructure
- **Expo** and the React Native community

---

**HiveSnaps**: _What's snappening today?_

Follow [@snapie](https://hive.blog/@snapie) · Join us on [Discord](https://discord.gg/CgJP7t7nWy)
