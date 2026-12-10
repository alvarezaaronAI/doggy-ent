#!/bin/sh

# Read the parent IDs from the commit itself; shallow clones may not have them.
parent=$(git cat-file commit HEAD 2>/dev/null | awk '
  /^$/ { exit }
  $1 == "parent" { if (++count == 1) first = $2 }
  END { if (count != 2) exit 1; print first }
') || exit 1
subject=$(git show -s --format=%s HEAD 2>/dev/null) || exit 1

# Vercel: 0 skips the build; 1 builds it. Match only reviewed merge commits.
case "$parent:$subject" in
  '86b4fedc2767354610f8296bdb94c22db95951f5:feat(auth): release Google sign-in (#115)' | \
  '5240a6c2f5cfc89b615908632a92792ed3bfda6c:feat(auth): deploy private Google sign-in pilot' | \
  '34d9ca308f23f626d320ae4778b6d810b245e697:fix(deploy): repair Admin Vercel build guard' | \
  '8ac4e571d5160b45de4fe2319890855a4d884d0d:feat(auth): release Google sign-in policies')
    exit 0 ;;
  *) exit 1 ;;
esac
