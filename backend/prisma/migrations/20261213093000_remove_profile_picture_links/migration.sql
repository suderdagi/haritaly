-- A profile picture used to be a link sent to PUT /api/users/profile. The app never sent one, so every
-- stored value came from outside the app and could point anywhere, for example at a server that records
-- who opened a profile. Profile photos are now uploaded to and stored by the server
-- (POST /api/users/profile/photo) and links are ignored, so the old ones are removed.
UPDATE "User" SET "profilePicture" = NULL WHERE "profilePicture" IS NOT NULL;
