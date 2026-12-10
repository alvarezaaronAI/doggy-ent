# Admin Vercel Build Guard

## Incident

- Vercel rejected Admin attempt `dpl_7M7fpN4tkaKxeKMhYTKSmHm5Mkd8`
  for `34d9ca3` before building: the inline ignored-build command was
  longer than the [256-character schema limit](https://openapi.vercel.sh/vercel.json).
- The production Admin alias still served protected artifact
  `dpl_GSLPZ5TehZ3g9w7dq7nxoX1GerrJ`. The storefront and Railway API did
  not fail. Keep that Admin artifact; this is not an Admin UI rollout.

## Repair And Verification

- `admin/vercel.json` now calls `sh ./ignore-build.sh` from its build root.
  The script retains the two historical approved first-parent/subject pairs
  and skips only the exact reviewed repair merge on `34d9ca3`. Unknown
  revisions proceed to build. Missing Git context does not skip a build.
- Both hosting configs suppress automatic previews on the two repair
  branches. The release targets `main` without merging the divergent
  integration tree; the same implementation is reconciled on `dev-main`.
- `sh -n ignore-build.sh` and all nine Admin tests passed on both
  baselines. Fixtures use a shallow Git checkout and cover both historical
  pairs, the repair pair, normal builds, wrong parent and non-merge commits.
- Read-only Railway preflight matched all 29 migration hashes, with every
  record completed and nothing staged. No schema or API runtime changes.

## Release Boundary

Use the exact merge subject `fix(deploy): repair Admin Vercel build guard`
on first parent `34d9ca308f23f626d320ae4778b6d810b245e697`. Verify the new
Admin attempt is CANCELED by the ignore rule, not ERROR, and the existing
Admin alias remains on its original artifact and requires authentication.
Check storefront and Railway health on the Git-triggered rollout.

The public Google sign-in candidate is separate. Do not enable it within
this repair; Google Cloud is in Testing, and its publish control depends on
approved Privacy and Terms links. No provider variables, secrets, customer
records, payments or DNS were changed.
