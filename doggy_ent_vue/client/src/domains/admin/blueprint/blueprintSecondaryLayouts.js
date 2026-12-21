const mapped = (title, mapId, nodeId, region = 'main') => ({ title, region, mapId, nodeId })
const source = (title, file, description, region = 'main') => ({
  title, region, file: `client/src/${file}`, description,
})

const shopHeader = () => source(
  'Shop navigation', 'app/layouts/SiteHeader.vue',
  'Links to the shop and account, with search and a bag opener.', 'header',
)
const shopFooter = () => mapped('Shop footer', 'storefront-guide', 'footer', 'footer')
const bagDrawer = () => mapped('Bag drawer', 'storefront-to-order', 'bag', 'overlay')
const productQuickView = () => source(
  'Product quick view', 'domains/products/ProductQuickView/ProductQuickView.vue',
  'Opens the selected treat with photos, size choices and bag actions.', 'overlay',
)

const policyLayout = title => [
  shopHeader(),
  source('Shop information links', 'domains/policies/components/PolicyContent.vue',
    'Lists the policy and help pages and marks the current page.', 'navigation'),
  mapped(title, 'storefront-guide', 'article'),
  mapped('Contact by email', 'storefront-guide', 'contact-link'),
  shopFooter(),
  bagDrawer(),
]

export const secondaryLayouts = {
  'policy-privacy': policyLayout('Privacy Policy'),
  'policy-terms': policyLayout('Terms of Service'),
  'policy-cookies': policyLayout('Cookies & current storage settings'),
  'policy-shipping': policyLayout('Shipping & returns'),
  'policy-contact': policyLayout('Contact information'),
  'policy-accessibility': policyLayout('Accessibility information'),
  'not-found': [
    shopHeader(),
    mapped('Page not found & ways back', 'storefront-guide', 'recover'),
    shopFooter(),
    bagDrawer(),
  ],
  'meet-brand': [
    shopHeader(),
    source('Story introduction', 'domains/storefront/components/StorefrontHero.vue',
      'Shows the brand story headline and photo with a link to meet the pair.'),
    mapped('Origin story', 'storefront-guide', 'brand'),
    mapped('Chase & Evie portraits', 'storefront-guide', 'portrait'),
    source('Journey, values & shop link', 'domains/storefront/components/BrandPageContent.vue',
      'Follows the portraits with story chapters, everyday moments, brand values and a link to the treats.'),
    shopFooter(),
    bagDrawer(),
  ],
  'campaign-detail': [
    shopHeader(),
    mapped('Missing or unavailable campaign', 'giving-campaign', 'recovery', 'overlay'),
    source('Campaign introduction', 'domains/storefront/components/StorefrontHero.vue',
      'Shows the published campaign name, description and hero image.'),
    source('Giving & schedule', 'domains/campaigns/components/CampaignGivingSummary.vue',
      'Summarizes the contribution and campaign dates.'),
    mapped('Partner story & contribution explainer', 'giving-campaign', 'story'),
    mapped('Eligible treat cards', 'storefront-to-order', 'card'),
    shopFooter(),
    productQuickView(),
    bagDrawer(),
  ],

  'account-sign-in': [
    mapped('Shared account form', 'account-social-sign-in', 'entry'),
  ],
  'account-create': [
    mapped('Account details & signup review', 'account-verification', 'signup'),
    mapped('Check your email', 'account-verification', 'pending', 'overlay'),
  ],
  'account-forgot-password': [
    mapped('Request a password reset link', 'account-recovery', 'forgot'),
  ],
  'account-reset-password': [
    mapped('Choose a new password', 'account-recovery', 'reset'),
  ],
  'account-verify-email': [
    mapped('Verify your email', 'account-verification', 'verify-page'),
    mapped('Request a new verification link', 'account-verification', 'request-link', 'overlay'),
  ],
  'account-dashboard': [
    mapped('Recent orders & account essentials', 'account-profile-tools', 'overview'),
    source('Your pack', 'domains/account/components/AccountPackSummary.vue',
      'Shows up to three active pet profiles and links to Pets.'),
  ],
  'account-profile': [
    mapped('Personal details & preferences', 'account-profile-tools', 'profile'),
    source('Sign-in & security', 'domains/account/views/AccountProfileView.vue',
      'Offers a password reset link below the profile and preferences sections.'),
    mapped('Profile edit dialog', 'account-profile-tools', 'profile-editor', 'overlay'),
  ],
  'account-pets': [
    mapped('Add or edit a pet', 'account-profile-tools', 'pet-editor', 'overlay'),
    mapped('Active & archived pets', 'account-profile-tools', 'pets'),
    source('Pet data & privacy', 'domains/account/components/AccountPetsSection.vue',
      'Explains archiving and lets the customer confirm permanent removal of pet details and photos.'),
  ],
  'account-addresses': [
    mapped('Default shipping address', 'account-profile-tools', 'addresses'),
    mapped('Address edit dialog', 'account-profile-tools', 'profile-editor', 'overlay'),
  ],
  'account-orders': [
    mapped('Order filters & history', 'account-shopping-history', 'orders'),
    mapped('Selected order details', 'account-shopping-history', 'detail'),
    mapped('Report an order issue', 'account-shopping-history', 'issue-dialog', 'overlay'),
  ],
  'account-order-detail': [
    mapped('Order details', 'account-shopping-history', 'detail'),
    mapped('Report an order issue', 'account-shopping-history', 'issue-dialog', 'overlay'),
  ],
  'account-help': [
    mapped('Order help & case list', 'account-shopping-history', 'help'),
    source('Selected case details', 'domains/account/components/AccountCaseDetail.vue',
      'Shows the original request, shop replies and any resolution for the selected case.', 'overlay'),
  ],
  'account-rewards': [
    mapped('Upcoming rewards', 'account-shopping-history', 'rewards'),
  ],
  'account-wishlist': [
    mapped('Saved treats', 'account-shopping-history', 'wishlist'),
    productQuickView(),
  ],

  'partner-studio': [
    mapped('Partner access', 'admin-content-studio', 'entry'),
    mapped('Page reference', 'admin-content-studio', 'preview'),
    mapped('Submit replacements', 'admin-content-studio', 'editor', 'aside'),
  ],
  'admin-content-studio': [
    mapped('Partner access', 'admin-content-studio', 'invite', 'overlay'),
    mapped('Page reference', 'admin-content-studio', 'preview'),
    mapped('Review submissions', 'admin-content-studio', 'editor', 'aside'),
  ],
  'admin-login': [
    mapped('Staff sign-in form', 'admin-access-reporting', 'login'),
    {
      ...mapped('Accept admin invitation', 'admin-accounts', 'invitation-form'),
      hiddenByDefault: true,
      condition: '/admin/login?invite=1',
    },
  ],
  'admin-accounts': [
    mapped('Admin accounts and invitations', 'admin-accounts', 'accounts'),
  ],
  'admin-dashboard': [
    mapped('Operations overview', 'admin-access-reporting', 'dashboard'),
    source('Needs attention & recent orders', 'domains/admin/views/AdminDashboardView.vue',
      'Lists work that needs attention, then shows recent orders with links to open them.'),
  ],
  'admin-products': [
    mapped('Product images editor', 'admin-catalogue', 'images', 'overlay'),
    source('Add or edit a product', 'domains/admin/components/AdminProductFormPanel.vue',
      'Edits the product description, options, pricing, inventory and visibility.', 'overlay'),
    mapped('Product filters & library', 'admin-catalogue', 'products'),
  ],
  'admin-batch-planner': [
    mapped('Meat receipts', 'admin-batch-planner', 'receipts'),
    mapped('Before and after weigh-ins', 'admin-batch-planner', 'weigh-ins'),
    mapped('Yield and actual batch', 'admin-batch-planner', 'form'),
    mapped('Posted batches and current stock', 'admin-batch-planner', 'history'),
  ],
  'admin-website': [
    source('Draft controls & section picker', 'domains/admin/views/AdminWebsiteView.vue',
      'Shows draft status and actions, then selects a page and section to edit.'),
    mapped('Website preview canvas', 'admin-catalogue', 'website'),
    source('Section editing fields', 'domains/admin/views/AdminWebsiteView.vue',
      'Shows the applicable website, presentation or commerce fields for the selected section.', 'aside'),
  ],
  'admin-orders': [
    source('Order status totals', 'domains/admin/components/AdminMetrics.vue',
      'Shows counts for all, pending, marked-paid and delivered orders.'),
    source('Payment review', 'domains/admin/components/AdminPaymentRecovery.vue',
      'Shows the read-only recovery queue when enabled.'),
    mapped('Order filters & table', 'admin-orders', 'list'),
  ],
  'admin-order-detail': [
    mapped('Order items', 'admin-orders', 'detail'),
    source('Stripe payment & refunds', 'domains/admin/components/AdminOrderStripePanel.vue',
      'Shows payment and refund results separately from fulfillment.'),
    source('Fulfillment status', 'domains/admin/components/AdminOrderStatusPanel.vue',
      'Shows the fulfillment state and available status changes.'),
    mapped('Tracking & shipment', 'admin-shipping', 'detail'),
    source('Customer email updates', 'domains/admin/components/AdminOrderEmailComposer.vue',
      'Lets staff select, preview and review a message for the order.'),
    source('Order summary', 'domains/admin/views/AdminOrderDetailView.vue',
      'Shows saved totals, customer and shipping details in the side column.', 'aside'),
  ],
  'admin-promos': [
    source('Create or edit a promo', 'domains/promos/components/PromoForm.vue',
      'Edits code, discount and eligibility before saving.', 'overlay'),
    source('Promo usage analytics', 'domains/admin/components/AdminPromoAnalytics.vue',
      'Shows recorded redemptions and discount totals for the selected code.', 'overlay'),
    mapped('Promo code library', 'admin-campaigns-promos', 'promos'),
    source('Code tester', 'domains/promos/components/PromoCodeTester.vue',
      'Tests a code against a sample order without redeeming it.', 'overlay'),
  ],
  'admin-campaigns': [
    source('Create or edit a campaign', 'domains/admin/components/AdminCampaignForm.vue',
      'Edits the campaign schedule, contribution rule and eligible products.', 'overlay'),
    mapped('Campaign impact', 'admin-campaigns-promos', 'impact', 'overlay'),
    mapped('Campaign filters & library', 'admin-campaigns-promos', 'campaigns'),
  ],
  'admin-customers': [
    mapped('Customer filters & directory', 'admin-customer-care', 'customers'),
  ],
  'admin-customer-detail': [
    mapped('Linked orders & guest matches', 'admin-customer-care', 'detail'),
    mapped('Active customer sessions', 'admin-customer-care', 'sessions', 'aside'),
  ],
  'admin-notifications': [
    mapped('Delivery metrics, filters & history', 'admin-email-operations', 'notifications'),
  ],
  'admin-email-templates': [
    source('Saved & starter templates', 'domains/admin/views/AdminEmailTemplatesView.vue',
      'Selects a saved draft or a starter template.'),
    mapped('Template preview', 'admin-email-operations', 'editor'),
    source('Receipt settings & content fields', 'domains/admin/views/AdminEmailTemplatesView.vue',
      'Shows automatic receipt settings followed by editable email content.', 'aside'),
  ],
  'admin-shipments': [
    mapped('Shipment totals, filters & history', 'admin-shipping', 'list'),
  ],
  'admin-order-issues': [
    mapped('Order issue filters & list', 'admin-customer-care', 'issues'),
    source('Selected issue & conversation', 'domains/admin/views/AdminOrderIssuesView.vue',
      'Shows the selected case with status, customer conversation, reply and internal-note tools.', 'overlay'),
  ],
  'admin-internal-issues': [
    mapped('Internal issue filters & list', 'admin-internal-issues', 'workspace'),
    source('Selected incident & history', 'domains/admin/components/AdminIssueHistory.vue',
      'Lists recorded events for the selected incident.', 'overlay'),
  ],
  'admin-system-blueprint': [
    mapped('Coverage inventory', 'admin-blueprint-workspace', 'blueprint', 'overlay'),
    source('Map & simulation controls', 'domains/admin/blueprint/AdminSystemBlueprintView.vue',
      'Selects a map and scenario and controls the replay.'),
    source('Blueprint canvas', 'domains/admin/blueprint/BlueprintCanvas.vue',
      'Displays the interactive graph and highlights replay steps.'),
    source('Blueprint inspector', 'domains/admin/blueprint/BlueprintInspector.vue',
      'Shows selected node details, links and replay steps.', 'aside'),
  ],
  'admin-reports': [
    mapped('Operational totals', 'admin-access-reporting', 'reports'),
    source('Order operations & delivery health', 'domains/admin/views/AdminReportsView.vue',
      'Breaks down order and delivery activity and links to the working queues.'),
  ],
  'admin-not-found': [
    mapped('Workspace page not found', 'admin-blueprint-workspace', 'not-found'),
  ],
}
