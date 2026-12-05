# Implementation report

> Historical report of an earlier environment, not setup instructions. Do not use its URLs, channels, or recorded operations to configure or modify a LINE OA. For isolated development, create dedicated dev resources and follow [the dev setup guide](SETUP.md).

LIFF now tries the server-side LINE-token-verified login first, then shows profile registration only for an unregistered LINE identity. Bootstrap users remain unregistered until they complete their profile; that step preserves existing roles and primary role, so rich-menu sync still uses the privileged account's primary role. The migration `20261204100000_bootstrap_admin_profile_pending` clears the mistaken registration marker only for bootstrap-assigned accounts with missing profile names; see README for deployment steps and scope. Existing users continue to log in through the verified LINE ID token flow.

## Limitations

Follow, message, and postback webhook events are validated but do not trigger business actions; unfollow is handled. Sync logs support manual retry, but there is no background retry queue/backoff. Refresh rotation is implemented, while access JWT revocation waits for token expiration; production should consider secure HttpOnly refresh cookies plus CSRF protection. The web UI currently implements registration and login only, so member benefits/history and provider/admin management functions are not available yet. A real CUSTOMER registration and visual in-client Rich Menu check remain to be performed with a LINE test account.
## Rich Menu test and service type registration (2026-12-04)

Verified that the configured LINE Messaging API token belongs to OA `[redacted development OA]`, the configured LINE Login/LIFF ID matches the web LIFF ID, and the PostgreSQL schema is current. Added distinct LIFF routes `/register/customer` and `/register/provider`; the authenticated first-registration screen offers **ผู้ใช้บริการ** and **ผู้ให้บริการ** and opens the selected form. A separate `TEST · SERVICE TYPE` Rich Menu opens those two routes directly for a new LINE identity. The login endpoint links this selection menu only for a LINE ID that has no user row; existing bootstrap/admin accounts keep their current role menu. After registration, the existing role sync replaces the selection menu with the role menu. The forms currently use only fields already present in the data model: required first name and last name, with phone number optional. These fields are assumptions based on existing schema, not new business requirements.

Registration accepts only `CUSTOMER` or `PROVIDER`; the server maps these to `CUSTOMER` or `PROVIDER` respectively. A public request cannot select privileged roles. Existing role assignments and primary role are preserved during profile completion, including bootstrap SUPER_ADMIN, so choosing a service type does not remove or elevate permissions. Seeding completed with one bootstrap SUPER_ADMIN account.

Created and uploaded separate CUSTOMER, SUPER_ADMIN, and service type choice rich menu images to the verified OA, stored their LINE menu IDs in `RichMenu`, and mapped CUSTOMER and SUPER_ADMIN to their matching roles. The service type choice menu has no role mapping and is linked only to new, unregistered LINE identities after token verification. The existing active SUPER_ADMIN account was linked to its menu. None of the menus was marked default, and the OA default menu was left unchanged. The CUSTOMER and SUPER_ADMIN menu tap areas open the LIFF app; the service type menu has separate LIFF actions for the customer and provider forms. The web UI currently implements registration/login only, so the CUSTOMER benefit/history and SUPER_ADMIN management functions are not available yet.

### Real LINE CUSTOMER test steps

1. Open the OA `[redacted development OA]` in LINE and follow it with a test account that is not already registered.
2. Open the configured LIFF app from the OA (or the app's LIFF URL) while logged in to that LINE account. The app verifies the LINE ID token, then shows the service type choices.
3. Select **ผู้ใช้บริการ** and verify the customer form route opens; enter a first name and last name, optionally enter a phone number, then submit.
4. Confirm registration succeeds and that the account receives the CUSTOMER role and corresponding per-user Rich Menu. Reopen the OA chat to see the linked menu.
5. Repeat with another test LINE account selecting **ผู้ให้บริการ**; confirm it receives PROVIDER with `profile.read` only.

The local database and LINE menu API operations succeeded. A full CUSTOMER registration was not performed because no test CUSTOMER LINE identity was supplied and this turn cannot operate a LINE client session. The dev server responds locally, but the app's live LIFF forms and menu display still need the above in-client check. The SUPER_ADMIN bootstrap identity is configured but is not yet registered; its menu link was accepted by LINE.

The service type Rich Menu is not the OA default. A new user must first open the LIFF URL and authenticate; the app attempts to link the selection menu to that LINE identity, and the user can then return to the OA chat. The initial LIFF screen also offers both forms; linking requires the user to have added the OA as a friend. Existing role assignments are not automatically changed.

A dedicated `TEST · PROVIDER` menu is mapped to PROVIDER and opens the existing LIFF app; provider management functions are not yet implemented. No registration audit records explicitly identified a prior PROVIDER registration, so no existing user roles were changed.


## Default service-type Rich Menu (2026-12-04)

Set the active `TEST · SERVICE TYPE` Rich Menu as the default for LINE OA `[redacted development OA]` through the LINE Messaging API and updated the `RichMenu.isDefault` state in PostgreSQL. Before setting it, verified the database record and fetched the LINE menu definition: the two tappable areas open the LIFF customer and provider registration routes. Read-back confirmed that LINE and the database identify the same menu as the single active default; credentials are not recorded here. Per-user Rich Menus still take precedence over this default, so users with role-linked menus continue to see their assigned menu.
