# <img src="assets/images/skypath-logo.png" width="60" alt="SkyPath Logo" align="center"> SkyPath

This is a cross-platform satellite tracking application created using [EXPO](https://expo.dev/)

## How to run the app

1. Install dependencies

   ```bash
   npm install --legacy-peer-deps
   ```
2. Create Migration (if needed)

   ```bash
   npx drizzle-kit generate
   ```

3. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

## Techonlogies Used:
- Drizzle ORM
- SQLite
- EXPO
- TypeScript
- JavaScript
- Async Storage
- [Satellite.js](https://github.com/shashwatak/satellite-js)
- [TLE.js](https://github.com/davidcalhoun/tle.js/)

## Acknowledgements:
- [Satellite.js](https://github.com/shashwatak/satellite-js) : Used for SGP4 satellite propagation.
- [CELESTRAK](https://celestrak.org/) : Source for all satellite data.
- [TLE.js](https://github.com/davidcalhoun/tle.js/) : Used for displaying TLE data.

## Contributors - Team Ratatouille

| Role             | Member                      |
| ---------------- | --------------------------- |
| Project Manager  | Geoff Ribu                  |
| Technical Lead   | Karanbir Singh              |
| Dev-Designer     | Keane Co                    |
| Dev-Designer     | Matthew Fabro               |
| Developer        | Vlex Androv Ponsaran        |
| Developer        | Cameron Benson              |
