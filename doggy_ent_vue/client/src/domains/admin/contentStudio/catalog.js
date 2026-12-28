import { createDefaultStorefrontContent, SECTION_CATALOG } from '../../storefront/content/sectionCatalog.js'
import { SAMPLE_REVIEWS } from '../../storefront/constants/sampleReviews.js'
import { page } from './catalogFields.js'
import { story, giving, products } from './catalogEditorial.js'
import { shopScreens } from './catalogScreens.js'

const defaults = createDefaultStorefrontContent()
const sections = Object.fromEntries(defaults.sections.map(({ id, settings }) => [id, settings]))
const { hero, spotlight, shop, giving: givingSpotlight, process, reviews, ingredients, about, promise, faq } = sections
const drops = sections['coming-soon']
const staticCopy = 'Replace this public-facing copy without changing the linked action or shop behavior.'
const reviewHint = 'Fictional review sample. Use only consented, attributable customer material; do not imply a verified purchase.'

const home = page('home', 'Storefront', 'Home', '/', ({ text, image, copy, hero: heroImages }) => {
  heroImages('labrador-pair-template.webp',
    'Wide 4:1 crop for the full-width hero. Keep both dogs together right of center, with quiet space for copy on the left. No baked-in lettering.',
    'Near 5:4 crop for the taller phone hero. Keep both faces together inside the center crop and test readability under the overlaid copy.')
  copy('Hero', [
    ['title', 'Main heading', hero.title],
    ['hero.eyebrow', 'Eyebrow', hero.eyebrow],
    ['hero.description', 'Introduction', hero.text],
    ['hero.alt', 'Photograph alt text', hero.imageAlt, 'Describe the approved photo, not the template or a marketing claim.'],
    ['hero.cta', 'Shop action', hero.buttonLabel],
    ['hero.story-action', 'Story action', hero.storyLabel],
  ], staticCopy)
  copy('Featured treat', [
    ['featured.eyebrow', 'Eyebrow', spotlight.eyebrow],
    ['featured.title', 'Heading', spotlight.title],
    ['featured.action', 'Quick View action', 'A closer look'],
  ], 'The featured product itself comes from Catalog. Replace its product photo and details in the matching product entry.')
  copy('Treat collection', [
    ['collection.title', 'Heading', shop.title],
    ['collection.description', 'Introduction', shop.text],
    ['collection.quick-view', 'Quick View action', defaults.presentation.cards.quickViewLabel],
    ['collection.add', 'Add to bag action', defaults.presentation.cards.addLabel],
  ], 'Keep the existing filters, availability, pricing and product selection behavior.')
  image('Giving spotlight', 'giving.image', 'Campaign spotlight photo', 'campaign-black-lab-template.webp', 1200, 900,
    '4:3 story-card frame on both devices. Use a partner-approved photograph; do not present this template as a beneficiary.')
  copy('Giving spotlight', [
    ['giving.title', 'Heading', givingSpotlight.title],
    ['giving.description', 'Introduction', givingSpotlight.text],
    ['giving.card-title', 'Card heading', 'A little support for a fresh start.'],
    ['giving.alt', 'Photograph alt text', 'Illustrative black Labrador on a walking trail'],
    ['giving.caption', 'Photograph caption', 'Campaign photograph template \u00b7 replace with approved partner photography'],
    ['giving.no-surcharge', 'No extra charge note', 'No extra donation at checkout.'],
    ['giving.action', 'Campaign action', 'Meet this campaign'],
  ], 'Keep contributions eligibility-based and business-funded. The campaign name, beneficiary and rule are not Home copy.')
  copy('Next Drops', [
    ['drops.title', 'Heading', drops.title],
    ['drops.description', 'Introduction', drops.text],
    ['drops.action', 'Shop action', drops.buttonLabel],
  ], 'Do not promise launch dates or availability without approval. Images reuse the matching product cover.')
  image('Made with care', 'process.image.desktop', 'Preparation photo: desktop', 'galleries/chicken-preparation-v1.webp', 1296, 1200,
    '1.08:1 desktop photo beside the process steps. Use a real preparation detail, not a stand-in for the actual kitchen.', 'desktop')
  image('Made with care', 'process.image.mobile', 'Preparation photo: mobile', 'galleries/chicken-preparation-v1.webp', 870, 600,
    '1.45:1 phone crop above the steps. Center the preparation detail and leave the bottom edge clear for the overlay.', 'mobile')
  copy('Made with care', [
    ['process.eyebrow', 'Eyebrow', process.eyebrow],
    ['process.title', 'Heading', process.title],
    ['process.description', 'Introduction', process.text],
    ['process.alt', 'Photograph alt text', process.imageAlt],
    ['process.photo-label', 'Photo overlay', 'Small batches. Thoughtful details.'],
    ['process.caption', 'Photograph caption', 'Illustrative preparation photo, not the actual kitchen.'],
    ...process.items.flatMap((item, i) => [
      ['process.step-' + (i + 1) + '.title', 'Step ' + (i + 1) + ' heading', item.title],
      ['process.step-' + (i + 1) + '.copy', 'Step ' + (i + 1) + ' description', item.text],
    ]),
    ['process.action', 'Process action', 'Our process'],
  ], 'Confirm that the replacement describes the real process. Avoid safety and health claims.')
  copy('Happy Pups', [
    ['reviews.eyebrow', 'Eyebrow', reviews.eyebrow],
    ['reviews.title', 'Heading', reviews.title],
    ['reviews.description', 'Introduction', reviews.text],
    ['reviews.caption', 'Sample gallery notice', reviews.caption],
    ['reviews.action', 'Disabled review action', 'Write a review'],
    ['reviews.sample-label', 'Sample review disclosure', 'Fictional review \u00b7 sample only'],
  ], reviewHint)
  const reviewKeys = ['chicken', 'beef', 'training', 'salmon', 'bundle', 'pumpkin', 'turkey']
  SAMPLE_REVIEWS.forEach((review, i) => {
    const key = 'reviews.' + reviewKeys[i]
    const section = 'Sample review: ' + review.product
    image(section, key + '.image', 'Review product thumbnail', 'galleries/' + reviewKeys[i] + '-texture-v1.webp', 168, 168,
      'Square 3x export for the shared 56 px thumbnail. This is illustrative product texture, not a customer photo.')
    copy(section, [
      [key + '.title', 'Review heading', review.title],
      [key + '.body', 'Review body', review.text],
      [key + '.author', 'Display name', review.name],
      [key + '.date', 'Display date', review.date],
      [key + '.product', 'Product label', review.product],
      [key + '.size', 'Bag size label', review.size],
      [key + '.rating', 'Star rating', String(review.rating)],
      [key + '.alt', 'Thumbnail alt text', review.product + ' illustrative texture template'],
    ], reviewHint)
  })
  copy('Ingredient promise', [
    ['ingredients.title', 'Heading', ingredients.title],
    ['ingredients.intro', 'Introduction', ingredients.text],
    ['ingredients.list-title', 'Ingredients heading', 'Ingredients, clearly listed.'],
    ['ingredients.list-text', 'Fallback ingredient explanation', 'Ingredients and analysis stay with each real product, not in a blanket storefront claim.'],
    ['ingredients.sizes-title', 'Bag-size heading', 'The right size for you.'],
    ['ingredients.sizes-text', 'Bag-size explanation', 'Compare bag sizes, prices and availability before you add.'],
    ['ingredients.care-title', 'Care heading', 'A little care goes a long way.'],
    ['ingredients.care-text', 'Fallback care explanation', 'Storage, feeding guidance and freshness information can be reviewed before choosing a treat.'],
    ['ingredients.help-title', 'Help heading', 'A little help when needed.'],
    ['ingredients.help-action', 'Help action', 'Shopping help'],
    ['ingredients.details-action', 'Product details action', 'Explore product details'],
    ['ingredients.action', 'Collection action', ingredients.buttonLabel],
  ], 'Product ingredients and feeding details belong to each product. Keep shop-level wording accurate without generalizing those facts.')
  image('Story teaser', 'about.image', 'Story teaser photo', 'brand-labs-adventure-template.webp', 1200, 800,
    '3:2 on desktop and mobile. Use a real shared adventure, with both dogs inside the center crop.')
  copy('Story teaser', [
    ['about.eyebrow', 'Eyebrow', about.eyebrow || 'The pair behind the name'],
    ['about.title', 'Heading', about.title],
    ['about.description', 'Introduction', about.text],
    ['about.alt', 'Photograph alt text', about.imageAlt],
    ['about.caption', 'Photograph caption', about.caption],
    ['about.action', 'Story action', about.buttonLabel],
  ], 'Tell the real brand story; distinguish illustrative photos until replaced.')
  promise.items.forEach((item, i) => text('Brand promises (hidden by default)', 'promise.' + (i + 1), 'Promise ' + (i + 1), item.title, 'Optional existing Home block. Confirm each claim before showing it.'))
  copy('Shopping help (hidden by default)', [
    ['faq.eyebrow', 'Eyebrow', faq.eyebrow],
    ['faq.title', 'Heading', faq.title],
    ...faq.items.flatMap((item, i) => [
      ['faq.' + (i + 1) + '.question', 'Question ' + (i + 1), item.title],
      ['faq.' + (i + 1) + '.answer', 'Answer ' + (i + 1), item.text],
    ]),
  ], 'Optional existing Home block. Confirm shipping and checkout language; do not set policy here.')
  copy('Optional editor blocks', [
    ['banner.title', 'Announcement banner heading', SECTION_CATALOG.banner.defaults.title],
    ['banner.action', 'Announcement banner action', SECTION_CATALOG.banner.defaults.buttonLabel],
    ['feature-story.title', 'Image and story heading', SECTION_CATALOG.story.defaults.title],
  ], 'Optional editor template, not an active offer or a new public section.')
})

const identity = page('identity', 'Shared', 'Brand identity and navigation', '/', ({ image, copy }) => {
  image('Brand marks', 'mark', 'Primary brand mark', 'logo', 512, 512,
    'Shared square transparent export for desktop and mobile. The current storefront uses a paw beside the shop name.')
  image('Brand marks', 'favicon', 'Browser tab icon', 'logo', 64, 64,
    'Square icon for browser tabs and bookmarks. Use a simple silhouette that reads clearly at 16 px, without lettering.')
  image('Brand marks', 'wordmark', 'Transparent wordmark', 'logo', 960, 240,
    'Wide 4:1 artwork with a transparent background for desktop and mobile. Use the approved shop lettering and leave breathing room at the edges.')
  image('Brand marks', 'email-logo', 'Email logo', 'logo', 256, 256,
    'Square artwork for light and dark email backgrounds. Keep the mark legible at 48 to 64 px. The approved artwork can be converted to PNG for email.')
  image('Brand marks', 'monogram', 'Decorative pattern tile', 'labrador-monogram-v1.webp', 720, 720,
    'Shared 2x square tile for the storefront 360 px repeat; also used on commerce cards. Keep edges repeatable and preserve text contrast.')
  copy('Header', [
    ['header.name', 'Header wordmark text', defaults.header.brandName],
    ['header.search', 'Search placeholder', defaults.header.searchPlaceholder],
    ...defaults.header.links.map((link, i) => ['header.link-' + (i + 1), 'Navigation item: ' + link.label, link.label]),
    ['header.sign-in', 'Sign-in link', 'Sign in'],
    ['header.bag', 'Bag label', 'Bag'],
  ], staticCopy)
  copy('Announcement strip', [['announcement.message', 'Default announcement', defaults.announcement.text]],
    'Shared default. Additional rotating messages are optional; do not invent offers, business terms or a sale.')
  copy('Search', [
    ['search.label', 'Search field label', 'Search treats'],
    ['search.submit', 'Search action label', 'Search collection'],
    ['search.empty', 'No matches message', 'No matching treats. Try a different search or filter.'],
  ], staticCopy)
  copy('Footer', [
    ['footer.name', 'Footer wordmark text', defaults.footer.brandName],
    ['footer.intro', 'Brand introduction', defaults.footer.text],
    ['footer.tagline', 'Tagline', defaults.footer.tagline],
    ['footer.shop-heading', 'Shop links heading', 'Shop & discover'],
    ['footer.help-heading', 'Help links heading', 'Here to help'],
    ...defaults.footer.links.map((link, i) => ['footer.link-' + (i + 1), 'Footer link: ' + link.label, link.label]),
    ['footer.account', 'Account link', 'Your account'],
    ['footer.shipping', 'Shipping link', 'Shipping & returns'],
    ['footer.contact', 'Contact link', 'Contact'],
    ['footer.privacy', 'Privacy link', 'Privacy'],
    ['footer.terms', 'Terms link', 'Terms'],
    ['footer.cookies', 'Storage link', 'Cookies & storage'],
    ['footer.accessibility', 'Accessibility link', 'Accessibility'],
  ], staticCopy)
  copy('Social links', [
    ['social.instagram', 'Instagram destination', defaults.footer.social.instagram],
    ['social.tiktok', 'TikTok destination', defaults.footer.social.tiktok],
    ['social.youtube', 'YouTube destination', defaults.footer.social.youtube],
  ], 'Use the full HTTPS address of the official shop profile. Leave blank when no approved profile exists.')
})

const quickView = page('quick-view', 'Shopping', 'Product Quick View', '/#shop', ({ copy }) => {
  const quick = defaults.presentation.quick
  copy('Product introduction', [
    ['title', 'Eyebrow', quick.title],
    ['intro', 'Introduction', quick.introduction],
    ['unavailable', 'Upcoming product notice', 'Coming soon. This product is not available yet.'],
    ['test-note', 'Test product notice', 'Testing product \u00b7 illustrative content \u00b7 not for sale.'],
  ], 'Labels shared by all Quick Views. Edit individual photos and product details on the matching product page in this catalog.')
  copy('Ingredients and care', [
    ['details-tab', 'Details tab', quick.detailsLabel],
    ['care-tab', 'Care tab', quick.careLabel],
    ['ingredients', 'Ingredients heading', 'Ingredients'],
    ['texture', 'Texture heading', 'Texture'],
    ['best-for', 'Best for heading', 'Best For'],
    ['freshness', 'Freshness heading', 'Freshness'],
    ['analysis', 'Analysis heading', 'Guaranteed Analysis'],
    ['storage', 'Storage and feeding heading', 'Storage & Feeding'],
  ], 'Keep labels clear without changing or implying product-specific facts.')
})

export const pages = [home, identity, story, giving, ...products, quickView, ...shopScreens]
