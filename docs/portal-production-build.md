# Production frontend build

This portal uses the existing self-hosted Keygen CE API in singleplayer mode. Supply the public tenant ID and API hostname through an ignored local production environment file. Keep all private deployment and Keygen server credentials out of the frontend build and source repository.

Set the client API version to 1.8. The sign-in screen relies on the structured password-required response. In an isolated copy of the deployed Keygen CE backend, a blank-password request returned CREDENTIALS_INVALID with API 1.7 and PASSWORD_REQUIRED with API 1.8.

Use the lockfile with pnpm 10 and build the frontend locally. The production server receives static build files through the existing SSH deployment channel. Run the browser checks and verify the staged build before switching the site.
