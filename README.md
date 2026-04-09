# <img src="assets/images/skypath-logo.png" width="80" alt="SkyPath Logo" align="center"> SkyPath

This is a cross-platform satellite tracking application created using [EXPO](https://expo.dev/).  
Managed using [GitHub Projects](https://github.com/orgs/uoa-compsci399-s2-2025/projects/24/views/1) and Discord.

## What our project is about
Our project is a cross-platform satellite tracking mobile application created using [EXPO](https://expo.dev/).  
Skypath is designed to help researchers from the Rattenbury Research Group track satellites in real time and learn about upcoming passes. Our goal for this project is to solve the mobile accessibility issues from their preexisting [Taiaho Dashboard](https://dashboard.taiaho.nz/) and create a better user experience when tracking satellites.

## Technologies Used:
- React Native (0.81.4)
- Drizzle ORM (0.44.5)
- Expo SQLite (16.0.8)
- EXPO (54.0.7)
- TypeScript (5.9.2)
- JavaScript
- Async Storage (2.2.0)
- [Satellite.js](https://github.com/shashwatak/satellite-js) (6.0.1)
- [TLE.js](https://github.com/davidcalhoun/tle.js/) (5.0.1)
- [React Native Select](https://github.com/azeezat/react-native-select) (2.1.8)

## Acknowledgements:
- [Satellite.js](https://github.com/shashwatak/satellite-js) : Used for SGP4 satellite propagation.
- [CelesTrak](https://celestrak.org/) : Source for all satellite data.
- [TLE.js](https://github.com/davidcalhoun/tle.js/) : Used for displaying TLE data.
- [React Native Select](https://github.com/azeezat/react-native-select) : Used to display platform agnostic dropdown menus.
- [Taiaho Dashboard](https://dashboard.taiaho.nz/) : Used as a references for features to implement.
- [N2YO](https://n2yo.com/) : Used to ensure the accuracy of our path calculations and referenced in our app.
- Nicholas Rattenbury & Joe Ashby : The clients for this project. They provided guidance regarding the physics of satellite tracking, and what features to implement in the app.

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

- [Development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo.

## Usage Examples
Demonstration videos of our project can be found in this [Youtube playlist](https://www.youtube.com/playlist?list=PLx5wtOJ0uM7BYVotL0mG3JDsEBELLsZ0s).

Screenshots of the application are available in this [Google Drive folder](https://drive.google.com/drive/folders/1v2e5ZcrS5WJAPUu25rqlK7zI_dMVGmMh?usp=sharing).

## Future Plans
- Weather-aware planning: integrate cloud cover/precipitation/wind and surface a simple “viewability” score.
- Visible-only mode: filter passes to when the satellite is sunlit and the observer is in darkness (one-tap toggle).
- UI polish: refine hierarchy/spacing/transitions; add loading skeletons, empty states, and clear error toasts.
- In-app guidance: add concise “i” panels for advanced features (e.g., prediction accuracy, min-elevation) with brief “why it matters.”


## Contributors - Team Ratatouille

| Role             | Member                      |
| ---------------- | --------------------------- |
| Project Manager  | Geoff Ribu                  |
| Technical Lead   | Karanbir Singh              |
| Dev-Designer     | Keane Co                    |
| Dev-Designer     | Matthew Fabro               |
| Developer        | Vlex Androv Ponsaran        |
| Developer        | Cameron Benson              |
