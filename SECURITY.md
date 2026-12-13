# Security policy

## Reporting a problem

If you find a security problem in Haritaly, please email **haritaly.destek@gmail.com** instead of opening a public issue. Say what you found and how to reproduce it. Reports are answered within a week, and a fix ships as soon as it is ready.

While testing, please use your own accounts and don't open, change or delete other people's data.

## What is supported

Security fixes go to the live API (https://haritaly.vercel.app) and the latest version of the app.

## How Haritaly protects people's data

- **Passwords** are stored as bcrypt hashes. After 10 wrong passwords for an email, or 50 from one network, sign-in is locked for 15 minutes.
- **Sign-in tokens** expire after 7 days. The app keeps the token in the iOS Keychain (the Android Keystore), never in a plain file.
- **What others see:** other users never receive email addresses, private places are only sent to their owner, and a blocked person can't see or find the one who blocked them.
- **Photos** are checked by their first bytes, so only real JPEG, PNG, WEBP and HEIC images are stored. They get random names, so their addresses can't be guessed. A profile picture can only be a photo uploaded this way, never a link to another site.
- **Input:** every request body is validated with Zod, and an error never sends internal details (database errors, stack traces) back.
- **Server logs** written by the API are JSON lines with email addresses masked and no IP addresses.
- **Secrets** (database address, JWT secret, OpenAI and Blob keys) live in environment variables on Vercel, never in this repository.
- **Dependencies:** the backend's production dependencies pass `npm audit`. Dependabot proposes backend and GitHub Actions updates every month; the app's packages are upgraded together with each Expo SDK.
