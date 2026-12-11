# Blueprint Page Wireframes

- Owner correction: preserve the original dark colors and dot grid. Reflect
  the live pages through the position and descriptions of their cards only.
  No images, faux controls, or source filenames in the cards.
- Scope: Coverage > Pages only. Keeps 44 page layouts, component-node
  navigation, related maps and search. No change to dropdowns, other tabs,
  simulations, storefront, Railway or customer data.
- Task branch: `fix/blueprint-preview-palette`. Release from the currently
  active Admin artifact's source; do not deploy the integration branch as a
  storefront or backend release.
- Local checks: 1,057 client tests and the isolated Blueprint build passed.
  Browser checks matched the original frame/card colors and 16 px dot grid,
  confirmed visible descriptions and no image elements or filenames on Home,
  confirmed stacked/side-by-side Checkout with no horizontal overflow, and
  verified both exact node navigation and focus on Related maps.
