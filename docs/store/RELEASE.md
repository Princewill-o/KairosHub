# Kairos World on the App Store and Google Play

The apps carry the whole platform inside them (Capacitor 9). Accounts, Scripture and family sync come from
https://kairos-games.vercel.app through the phone's own network (`native/native.js`). Set `KAIROS_SITE` when building to point elsewhere.

App id on both stores: `uk.co.prwl.kairos`. **It can never change after the first upload**, so change it now in
`capacitor.config.json`, `android/app/build.gradle` (namespace and applicationId), the MainActivity package folder and Xcode if you want another.

## Build
Needs Node 24. `npm ci`, then:
- Android: `npm run native:android` opens Android Studio (SDK 37). Or `cd android && ./gradlew bundleRelease`.
- iOS (a Mac with Xcode): `npm run native:ios`, choose your team under Signing & Capabilities, then Product > Archive.
- GitHub Actions, "iOS and Android apps", builds a test APK, an unsigned store bundle and an iOS simulator app on every push.

## Google Play
1. Open a Play Console account and create the app "Kairos World" (Game, Free).
2. Make an upload key once and keep it safe, outside this repository:
   `keytool -genkeypair -v -keystore kairos-upload.jks -alias kairos -keyalg RSA -keysize 2048 -validity 10000`
3. Set `KAIROS_KEYSTORE`, `KAIROS_KEYSTORE_PASSWORD`, `KAIROS_KEY_ALIAS`, `KAIROS_KEY_PASSWORD`, raise `KAIROS_BUILD`, and run `./gradlew bundleRelease`.
4. Upload `android/app/build/outputs/bundle/release/app-release.aab` to Internal testing first.
5. New personal accounts usually have to run a closed test before production: check the current rule in the Console.

## App Store
1. Join the Apple Developer Program, register the id above, and create the app in App Store Connect.
2. Archive in Xcode, Distribute App, then test with TestFlight before review.
3. Review notes: say the game works with no account, and give a test parent login.

## Listing
- **Name:** Kairos World
- **Subtitle (30):** Bible stories, games and life
- **Short description (80):** Walk the Bible in 3D, play Bible games and live a whole life of faith.
- **Category:** Games > Role Playing (Google), Games > Role Playing and Education (Apple)
- **Description:** Walk through the Bible from Creation to the new creation in 43 stories told in 3D. Meet the people, learn a verse, answer three questions and earn a star. Teachers get a ready lesson plan for each one. Then step into Kairos World: a low-poly London with a church, friends, jobs and choices, where you can live a whole life of faith. Sixteen Bible games are inside too. No adverts.
- **Privacy policy:** https://kairos-games.vercel.app/privacy.html
- **Support:** https://kairos-games.vercel.app/support.html

## Privacy answers (both stores)
Collected only with a family account, linked to the person, never used for tracking or adverts: name, email, gameplay progress; Google also asks about children's ages typed by a parent (Other info). Encrypted in transit: yes. Deletion: inside the app, Account > Delete my account.

## Read before you submit
- **Age rating:** the life sim includes arrest, prison, alcohol and drug temptation, and persecution. Answer the questionnaires with those in mind. Expect about 12+/Teen, not a children's rating.
- **Do not choose Apple's Kids Category or a Google target age under 13 for this app.** Those need a parental gate on outside links and rule out the story content above. If you want a children's listing, release the Kids Bible walk as its own app.
- **Live online play** needs the multiplayer server hosted (`docs/ONLINE.md`). Until then, don't advertise it. Player chat also needs reporting and blocking for Apple (guideline 1.2).
- **Church name:** have Kharis Church's written permission for its name, logo and sermons, since reviewers may ask.
