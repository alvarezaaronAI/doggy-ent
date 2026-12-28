# Changelog

## 0.1.2 - CE-018

Patch: Align main with the existing storefront, API and private Admin builds. Restore one reproducible release without enabling features or changing the hosted database.

## 0.1.1 - CE-017

Patch: show the running storefront version beside the policy links and prepare
Apple account linking behind disabled switches. This is a small display change,
not a new sign-in option for customers. No change to Apple Pay or enrollment.
No new migration relative to the live API. See the release record for deployment
and recovery evidence; a version in source is not proof of promotion.

## Unreleased - 0.1.0 Baseline

This establishes prelaunch release tracking, not a published release or launch certification. Existing client/server package versions are implementation metadata, not storefront release status. No release tag is created by this setup.

- Add project agent roles, safe Git preflight, PR guidance and test CI.
- Add clearly marked draft policy/help pages and essential-storage information.
- Document phased customer-data, privacy and launch decisions.

Release notes will identify an accepted source SHA, test evidence, migrations, deployment IDs and rollback limits when a release is actually approved. Reserve `1.0.0` for accepted real-customer launch gates.
