import { createDefaultStorefrontContent } from '../../../../../shared/storefront/sectionCatalog.js'
import { secondaryLayouts } from './blueprintSecondaryLayouts.js'

const widget = (title, file, description, region = 'main') => ({ title, file: 'client/src/' + file + '.vue', description, region })
const mapped = (title, mapId, nodeId, region = 'main') => ({ title, mapId, nodeId, region })

const homeSection = (title, file, description) => widget(title, 'domains/storefront/Home/sections/' + file, description)
const sections = {
  hero: homeSection('Hero', 'HeroSection', 'Opening image, shop headline and primary storefront action.'),
  promise: homeSection('Brand promises', 'BrandPromiseStrip', 'Short links to the ingredient, process and brand sections.'),
  spotlight: homeSection('Featured treat', 'ProductSpotlightSection', 'Featured product summary, sizes and quick view.'),
  collection: mapped('Treat collection', 'storefront-startup', 'grid'),
  giving: mapped('Giving spotlight', 'storefront-startup', 'giving-state'),
  drops: homeSection('Next Drops', 'NextDropsSection', 'Preview of the products marked as coming soon.'),
  process: homeSection('How treats are made', 'ProcessSection', 'Storefront presentation of the preparation process.'),
  gallery: homeSection('Reviews preview', 'ReviewsPreviewSection', 'Product imagery and review-preview content.'),
  ingredients: homeSection('Ingredients', 'IngredientsAnalysisSection', 'Ingredient information and the featured treat link.'),
  brand: homeSection('Meet Chase & Evie', 'AboutBrandSection', 'Brand introduction and link to the full story.'),
  help: homeSection('Shopping help', 'ShopHelpSection', 'Answers to common storefront questions.'),
}
const home = [
  widget('Announcement bar', 'app/layouts/PromoStrip', 'Store announcement above the main navigation.', 'header'),
  widget('Storefront header', 'app/layouts/SiteHeader', 'Main navigation, search, account and shopping bag.', 'header'),
  ...createDefaultStorefrontContent().sections.flatMap(({ type, visible }) => [
    { ...sections[type], ...(visible ? {} : { hiddenByDefault: true, condition: 'Hidden by default' }) },
    ...(type === 'collection' ? [{
      ...mapped('Product cards', 'storefront-to-order', 'card'), condition: 'Repeated inside Treat collection',
    }] : []),
  ]),
  mapped('Storefront footer', 'storefront-guide', 'footer', 'footer'),
  mapped('Bag drawer', 'storefront-to-order', 'bag', 'overlay'),
  widget('Product quick view', 'domains/products/ProductQuickView/ProductQuickView', 'Product, size and quantity details shown in a dialog.', 'overlay'),
]

const checkoutWidget = (title, file, description, region) =>
  widget(title, 'domains/checkout/Checkout/' + file, description, region)
const checkout = [
  checkoutWidget('Checkout header and progress', 'CheckoutLayout', 'Back to shop, security label and checkout steps.', 'header'),
  checkoutWidget('Contact & sign-in', 'CheckoutContactSection', 'Guest or account entry, email, phone and delivery notes.'),
  checkoutWidget('Shipping address', 'CheckoutShippingSection', 'U.S. delivery address and address review.'),
  checkoutWidget('Delivery method', 'CheckoutDeliverySection', 'Available delivery options, prices and the selected rate.'),
  mapped('Payment', 'checkout-wallets', 'checkout'),
  checkoutWidget('Place order', 'CheckoutSubmitSection', 'Checkout validation message and the final secure-order action.'),
  mapped('Order summary & promo', 'checkout-rules', 'summary', 'aside'),
  widget('Giving preview', 'domains/checkout/OrderSummary/CheckoutCampaignPreview', 'Eligible campaign attribution next to the checkout summary.', 'aside'),
  checkoutWidget('Sign-in or signup dialog', 'CheckoutAuthModal', 'Shared account entry, opened without leaving the checkout page.', 'overlay'),
  { ...mapped('Shared account form', 'account-social-sign-in', 'entry', 'overlay'), condition: 'Inside the checkout sign-in dialog' },
  checkoutWidget('Processing or recovery overlay', 'CheckoutProcessingOverlay', 'Progress while payment or order recovery is running.', 'overlay'),
]

const confirmationContent = 'domains/checkout/OrderSuccess/OrderConfirmationContent'
const layouts = {
  ...secondaryLayouts,
  home,
  checkout,
  'order-success': [
    widget('Order confirmation header', 'domains/checkout/views/OrderSuccessView', 'Shop navigation above the scoped order result.', 'header'),
    mapped('Order and payment confirmation', 'storefront-to-order', 'receipt'),
    widget('Order items', 'shared/components/CommerceItemCard', 'Each saved item, quantity and price on the order.'),
    widget('Receipt & updates', confirmationContent, 'Receipt delivery status and account history link.', 'aside'),
    widget('Shipping and help', confirmationContent, 'Saved address, shipment tracking when available, and help links.', 'aside'),
  ],
}

const accountChrome = [
  widget('Storefront header', 'app/layouts/SiteHeader', 'Main navigation, search, account and shopping bag.', 'header'),
  mapped('Storefront footer', 'storefront-guide', 'footer', 'footer'),
  mapped('Bag drawer', 'storefront-to-order', 'bag', 'overlay'),
]
const accountNavigation = widget('Account navigation', 'domains/account/components/AccountNav', 'Account links in the desktop sidebar or mobile menu.', 'navigation')
const adminChrome = [
  widget('Admin header', 'domains/admin/components/AdminHeader', 'Workspace heading and staff account actions.', 'header'),
  widget('Admin navigation', 'domains/admin/components/AdminSidebar', 'The staff workspace menu alongside the protected Admin page.', 'navigation'),
]

export function createBlueprintPageLayouts(pages, maps) {
  const byMap = new Map(maps.map(map => [map.id, map]))
  return pages.map(page => {
    const isAccountWorkspace = ['account-dashboard', 'account-profile', 'account-pets', 'account-addresses', 'account-orders',
      'account-order-detail', 'account-help', 'account-wishlist', 'account-rewards'].includes(page.id)
    const isAdminWorkspace = page.group === 'Admin' && !['admin-login', 'admin-not-found', 'partner-studio'].includes(page.id)
    const content = layouts[page.id] || []
    const chrome = isAdminWorkspace ? adminChrome : page.group === 'Account'
      ? [...accountChrome, ...(isAccountWorkspace ? [accountNavigation] : [])] : []
    const widgets = (content.length ? [...chrome, ...content] : []).map((card, index) => {
      if (!card.mapId) return { ...card, id: index }
      const map = byMap.get(card.mapId)
      const node = map?.nodes[card.nodeId]
      if (!node || node.kind !== 'vue') throw new Error(`Invalid Blueprint widget: ${page.id} / ${card.title}`)
      return {
        ...card, id: index, description: card.description || node.description,
        file: node.file,
      }
    })
    return { ...page, sidebar: page.id === 'checkout' ? 'summary' : 'right', widgets }
  })
}
