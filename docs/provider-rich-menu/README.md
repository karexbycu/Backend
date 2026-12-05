# Provider Rich Menu

The API integrates with LINE Rich Menus through the Messaging API. `src/services/line.ts` contains the LINE API operations; the webhook and user-role endpoints in `src/index.ts` trigger menu synchronization. The `DEV-PROVIDER` menu is configured to open the provider LIFF portal at `/provider`.

The former browser simulator and screenshots are frontend documentation and live in the [Frontend repository](https://github.com/karexbycu/Frontend). This backend repository does not include the frontend assets.
