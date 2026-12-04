# Release checks and operations

Use separate databases, upload buckets, secrets, and Expo API origins for staging and production. Configure each environment using [.env.example](../.env.example). The GitHub **Web and database** and **Mobile** checks use disposable infrastructure. Require those checks on `main` through GitHub branch protection.

## Local demo

Use a new loopback PostgreSQL database named `acs_demo`. Set both database URLs in the root `.env`, apply the migrations, and set distinct demo passwords without putting them in shell history.

```bash
npm run db:migrate:deploy
read -r -s ACS_DEMO_ADMIN_PASSWORD
read -r -s ACS_DEMO_MEMBER_PASSWORD
export ACS_DEMO_ADMIN_PASSWORD ACS_DEMO_MEMBER_PASSWORD
ACS_DEMO_SEED=1 npm run db:seed
unset ACS_DEMO_ADMIN_PASSWORD ACS_DEMO_MEMBER_PASSWORD
```

The demo admin phone is `01700000000` and its member ID is `ACSADMIN01`. The member phones are `01811111111` and `01922222222`. Staff also complete authenticator enrollment. The seed refuses hosted or nonempty targets and runs all writes in one transaction. For integration smoke checks, use a separate, empty `acs_test` database with the migrations applied and run `ACS_SMOKE_TEST=1 node scripts/smoke.mjs` after building the web app.

## Database migration and recovery

1. Take a database backup or Neon point-in-time restore point and preserve an inventory of the upload bucket. Restore a copy into an isolated environment. Compare member, deposit, passbook, withdrawal, and profit counts and recent balances against the source. Check a payment slip and a withdrawal receipt against the restored data.
2. A fresh database can run `npm run db:migrate:deploy` directly. For an existing pre-migration database, compare its schema against the baseline on the restored copy. In a full Git checkout, export the old Prisma data model and run the read-only comparison:

   ```bash
   git show 07eb90161ba41aac3f94562e97a2cdf88b327489:prisma/schema.prisma > /tmp/acs-baseline.prisma
   npx prisma migrate diff --from-url "$DATABASE_URL_UNPOOLED" \
     --to-schema-datamodel /tmp/acs-baseline.prisma --exit-code
   ```

   Exit status `2` means the schemas differ. Review each difference. Older deployments may be missing schema changes in the `prisma/add-*.sql` files. Rehearse the reviewed corrections on the restored copy and repeat the comparison. After confirming equivalence, record the baseline and apply the launch migration:

   ```bash
   npx prisma migrate resolve --applied 20261127084224_baseline
   npm run db:migrate:deploy
   npx prisma migrate status
   ```

3. Verify ledger totals and review any legacy fractional-amount audit rows on the upgraded copy. Check staff sign-in, deposit reconciliation, withdrawal settlement and receipt download. Have two staff rehearse approving a receiving-account change and a profit distribution.
4. Pause live money writes for the migration. Repeat the snapshot and baseline checks on the live target, then deploy the compatible application before reopening writes. Restoring a database to an earlier point also removes newer writes. Preserve and reconcile any writes after that point before reopening.
5. Record the restore time, restore point, reconciliation totals, and operator. Practice a fresh restore before accepting real funds.

Use a durable PostgreSQL database with a pooled application URL and a direct migration URL. Use a private bucket per environment.

## Staff and member operations

- Set `JWT_SECRET` and `ACS_TOTP_KEY` separately for each environment. Generate the MFA encryption key with `openssl rand -hex 32` and retain a protected copy. Existing sessions must sign in again after the session migration.
- Issue office-approved codes from a trusted terminal. Use a non-sensitive case reference and deliver the code directly to the verified person outside shared logs.

  ```bash
  node scripts/issue-auth-code.mjs staff-enrollment STAFF_MEMBER_ID ADMIN_MEMBER_ID OFFICE_CASE_REFERENCE
  node scripts/issue-auth-code.mjs password-reset MEMBER_ID ADMIN_MEMBER_ID OFFICE_CASE_REFERENCE
  ```

- Configure office support contacts. Set `ACS_ASSISTED_VERIFICATION_ENABLED=true` only after ACS approves the office verification process and trains the reviewing admins. Record the outcome and reference in the app. Keep digital NID collection disabled.
- Configure and verify receiving accounts with two active admins before accepting transfers. Test photo and PDF uploads in staging and confirm receipt access using the designated reviewer accounts.

## Expo builds and OTA updates

Set `EXPO_PUBLIC_API_URL` in each EAS environment. Use separate HTTPS origins for `preview` and `production`. Preview uses a separate app identifier and runtime and can be installed alongside production. Prepare signed EAS builds and test installation, sign-in, deposit entry, withdrawal receipts, and startup on Android and iOS devices. Verify the new native release before preparing an OTA update for its runtime.

Keep local development on its local API. After any native dependency, permission, update URL, certificate, or configuration change, bump the native runtime in `mobile/app.json` and rebuild the binaries.

Production native builds work with their embedded app. Production OTA is enabled only when a code-signing certificate and key ID are configured. Generate separate signing certificates for staging and production using [Expo's code-signing guide](https://docs.expo.dev/eas-update/code-signing/). Set `ACS_MOBILE_OTA_CERTIFICATE` to a path relative to `mobile/` and provide `ACS_MOBILE_OTA_KEY_ID` in the corresponding build environment. Include the public certificate in the EAS build input. Keep the matching private key offline or in a protected release runner. The Next.js deployment only receives prepared artifacts.

On the deployment that serves the matching update, set `ACS_MOBILE_OTA_PROFILE` to `preview` or `production` and `ACS_MOBILE_OTA_ORIGIN` to the HTTPS API origin with no trailing slash. Run the following in `mobile/` after supplying the matching API origin, public certificate, key ID, and the path to the protected private key in `ACS_MOBILE_OTA_PRIVATE_KEY_FILE`.

```bash
ACS_MOBILE_RELEASE=preview npm run ota:publish
```

The command prepares local files. The update goes live when the matching web deployment includes them. Save the release ID and archive its artifacts with the source revision. Rehearse on signed preview builds first. Prepare a separate production artifact using production values. Keep archived assets available for devices that received their manifests and track the hosting platform's artifact size limits.

To roll back an OTA update, start from its deployed artifact tree and prepare the known-good release with a fresh signed manifest for the same native runtime.

```bash
ACS_MOBILE_RELEASE=preview npm run ota:publish -- --rollback KNOWN_GOOD_RELEASE_ID
```

The packer verifies the archived signature and asset hashes, retains prior assets, and activates the replacement after its artifacts are complete. Deploy it to the same environment and verify it on an affected device. Keep prior native builds available for native issues and reconcile any financial records created during an incident.
