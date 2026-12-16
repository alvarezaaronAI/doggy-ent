import { PAGE_PRESENTATION } from '../../storefront/content/pagePresentation.js'
import { page } from './catalogFields.js'

const brand = PAGE_PRESENTATION.brand
const campaign = PAGE_PRESENTATION.campaign
const storyHint = 'Use real brand memories and approved photos; the bundled examples do not document the real Chase or Evie.'
const givingHint = 'Use approved partner facts. Giving is funded by the shop and attribution is not proof of a payout.'
const exampleHint = 'Fictional programme example. Replace only with a programme the partner has confirmed and authorized for publication.'

export const story = page('story', 'Storefront', 'Meet Chase & Evie', '/meet-chase-evie', ({ image, copy, hero }) => {
  hero('brand-labs-adventure-template.webp',
    'Wide woodland or outdoor scene. Keep the pair in the central-right area and leave the left quiet enough for text.',
    'Tighter phone crop. Keep both heads near the center, with room for the title over the photograph.')
  copy('Hero', [
    ['title', 'Page title', brand.title],
    ['hero.eyebrow', 'Eyebrow', 'The pair behind the name'],
    ['hero.intro', 'Introduction', brand.introduction],
    ['hero.alt', 'Hero alt text', brand.heroAlt],
    ['hero.action', 'Portrait section action', 'Meet the pair'],
  ], storyHint)
  copy('Origin story', [
    ['origin.eyebrow', 'Eyebrow', 'Before the brand'],
    ['origin.title', 'Heading', brand.storyTitle],
    ...brand.story.split('\n\n').map((sample, i) => ['origin.paragraph-' + (i + 1), 'Origin paragraph ' + (i + 1), sample]),
  ], storyHint)
  copy('The pair', [
    ['portraits.title', 'Portraits heading', brand.pairTitle],
    ['portraits.caption', 'Sample photograph caption', 'Portrait templates \u00b7 real Chase & Evie photos to follow'],
    ['portraits.note-title', 'Memory prompt heading', 'The little things worth remembering.'],
    ['portraits.note', 'Memory prompt', 'A favourite walk, a familiar habit, a personality all their own.'],
  ], storyHint)
  brand.portraits.forEach((portrait, i) => {
    const key = i === 0 ? 'chase' : 'evie'
    const file = i === 0 ? 'campaign-black-lab-template.webp' : 'partner-yellow-lab-template.webp'
    image('The pair', key + '.desktop', portrait.name + ' portrait: desktop', file, 1130, 1000,
      '1.13:1 desktop portrait. Frame the real dog at eye level, leaving room around the head and ears.', 'desktop')
    image('The pair', key + '.mobile', portrait.name + ' portrait: mobile', file, 900, 720,
      '5:4 portrait crop on phones. Keep the eyes and face around the upper center.', 'mobile')
    copy('The pair', [
      [key + '.name', portrait.name + ' display name', portrait.name],
      [key + '.tagline', portrait.name + ' tagline', portrait.tagline],
      [key + '.bio', portrait.name + ' biography', portrait.text],
      [key + '.alt', portrait.name + ' portrait alt text', portrait.alt],
    ], storyHint)
  })
  copy('Story chapters', [
    ['journey.eyebrow', 'Eyebrow', 'Our beginning'],
    ['journey.title', 'Heading', brand.journeyTitle],
    ['journey.intro', 'Introduction', 'Short chapters for the moments that brought the brand to life.'],
    ...brand.journey.flatMap((item, i) => [
      ['journey.chapter-' + (i + 1) + '.title', 'Chapter ' + (i + 1) + ' heading', item.title],
      ['journey.chapter-' + (i + 1) + '.copy', 'Chapter ' + (i + 1) + ' story', item.text],
    ]),
  ], 'Use a real milestone in each chapter; the starter copy is a writing prompt.')
  image('Everyday moments', 'moments.image', 'Everyday adventure photo', 'brand-labs-adventure-template.webp', 1320, 800,
    '1.65:1 on both devices. Select an everyday photo with subjects inside the central crop.')
  copy('Everyday moments', [
    ['moments.eyebrow', 'Eyebrow', 'Away from the treat bag'],
    ['moments.title', 'Heading', brand.galleryTitle],
    ['moments.intro', 'Description', 'Room for the muddy walks, quiet afternoons, and ordinary moments that make them themselves.'],
    ['moments.alt', 'Photograph alt text', 'Illustrative black and yellow Labradors on a woodland walk'],
    ['moments.caption', 'Photograph caption', 'Everyday moments \u00b7 illustrative photo, not the real Chase & Evie'],
  ], storyHint)
  copy('Brand values', [
    ['values.eyebrow', 'Eyebrow', 'Our approach'],
    ['values.title', 'Heading', brand.valuesTitle],
    ['values.intro', 'Introduction', 'Thoughtful ingredients, small batches, and good company.'],
    ['values.ingredients.title', 'Ingredient value heading', 'Simple ingredients'],
    ['values.ingredients.copy', 'Ingredient value explanation', 'Straightforward ingredients, with the details kept alongside each treat.'],
    ['values.process.title', 'Process value heading', 'Small-batch care'],
    ['values.process.copy', 'Process value explanation', 'Thoughtful preparation, from protein cuts to the finished treat bag.'],
    ['values.company.title', 'Good company value heading', 'Good company'],
    ['values.company.copy', 'Good company explanation', 'Something to feel good about sharing in the everyday moments with your pup.'],
  ], 'Use accurate values and process descriptions, not medical or blanket ingredient claims.')
  copy('Shop invitation', [
    ['closing.eyebrow', 'Eyebrow', 'Good treats. Good company.'],
    ['closing.title', 'Heading', brand.closingTitle],
    ['closing.action', 'Shop action', 'Explore the treats'],
  ], 'End with an invitation to the existing shop collection.')
})

export const giving = page('giving', 'Storefront', 'Giving campaign', '/campaigns/test-meadow-haven-giving', ({ image, copy, hero }) => {
  hero('campaign-black-lab-template.webp',
    'Wide 4:1 approved campaign photo. Keep the main subject near center-right with quiet space for the title.',
    'Phone crop of approved campaign photography. Keep the subject near the center and check that text remains readable.')
  copy('Hero', [
    ['title', 'Campaign name', '[TEST] Meadow Haven Giving', 'Fictional campaign name, not an announcement. Confirm the partner-approved name for a real campaign.'],
    ['hero.eyebrow', 'Example eyebrow', 'Example giving campaign'],
    ['hero.intro', 'Campaign introduction', 'Add the story and the work your partner does.', 'This is the current editor prompt, not a saved campaign description. Replace it with approved campaign copy.'],
    ['hero.alt', 'Hero alt text', 'Illustrative black Labrador on a walking trail'],
    ['hero.action', 'Eligible treats action', 'Shop eligible treats'],
  ], givingHint)
  copy('Contribution and schedule', [
    ['rule.title', 'Giving explanation heading', campaign.givingTitle],
    ['rule.note', 'Fictional rule disclosure', 'Fictional example rule \u00b7 no real donation pledge or payout is represented.'],
  ], 'Amounts, contribution rules, dates and eligibility are configured separately. Do not set or promise them in copy.')
  image('Partner story', 'partner.image', 'Partner feature photo', 'partner-yellow-lab-template.webp', 1200, 1000,
    '6:5 on both devices. Use a partner-approved photograph and permission for identifiable subjects.')
  copy('Partner story', [
    ['partner.eyebrow', 'Eyebrow', campaign.partnerLabel],
    ['partner.name', 'Fictional beneficiary name', 'Meadow Haven'],
    ['partner.title', 'Story heading', campaign.storyTitle],
    ['partner.story', 'Story body', 'Add the story and the work your partner does.'],
    ['partner.alt', 'Photograph alt text', 'Illustrative yellow Labrador in a comfortable care room'],
    ['partner.caption', 'Photograph caption', 'Partner story \u00b7 fictional example, not an actual beneficiary'],
    ['partner.action', 'Partner link label', 'Meet the partner'],
  ], givingHint)
  copy('Programme examples', [
    ['programs.eyebrow', 'Eyebrow', 'The work behind the story'],
    ['programs.title', 'Heading', campaign.programsTitle],
    ['programs.intro', 'Introduction', 'Three fictional programme examples, ready for your future partner facts.'],
    ['programs.label', 'Example disclosure', 'Fictional programme example'],
  ], exampleHint)
  const programs = [
    ['comfort', 'Everyday comfort', 'Meals, a safe place to rest and gentle routines.', 'partner-yellow-lab-template.webp'],
    ['foster', 'Foster support', 'Practical support while dogs settle into temporary homes.', 'campaign-black-lab-template.webp'],
    ['introductions', 'Thoughtful introductions', 'Helping the next chapter start with the right match.', 'brand-labs-adventure-template.webp'],
  ]
  for (const [key, title, sample, file] of programs) {
    image('Programme examples', 'programs.' + key + '.image', title + ' photo', file, 930, 600,
      '1.55:1 card crop on both devices. Use approved photos of the specific work, not illustrative proof.')
    copy('Programme examples', [
      ['programs.' + key + '.title', title + ' heading', title],
      ['programs.' + key + '.body', title + ' description', sample],
      ['programs.' + key + '.alt', title + ' photo alt text', 'Illustrative Labrador photograph: ' + title],
    ], exampleHint)
  }
  copy('Why this partner', [
    ['why.eyebrow', 'Eyebrow', 'Why this partner'],
    ['why.title', 'Heading', campaign.whyTitle],
    ['why.intro', 'Introduction', 'A place to explain the connection, not just display a name.'],
    ['why.care-title', 'Care heading', 'Care that feels personal.'],
    ['why.care-copy', 'Care explanation', 'Share the real values, local connection and work that made this partner meaningful to your brand.'],
    ['why.clarity-title', 'Clarity heading', 'Clarity about the giving.'],
    ['why.clarity-copy', 'Clarity explanation', 'Explain the actual campaign rule and publish partner updates only when verified.'],
    ['why.note', 'Example notice', 'Fictional partner examples. Attribution is not proof of a payout.'],
  ], exampleHint)
  copy('How giving works', [
    ['steps.eyebrow', 'Eyebrow', 'Nothing extra at checkout'],
    ['steps.title', 'Heading', 'From your bag to a little good.'],
    ['steps.intro', 'Introduction', 'The contribution comes from the business, not an extra charge to you.'],
    ['steps.choose-title', 'Step 1 heading', 'Choose an eligible treat.'],
    ['steps.choose-copy', 'Step 1 explanation', 'Look for the soft emerald campaign marker when giving is active.'],
    ['steps.checkout-title', 'Step 2 heading', 'Checkout as usual.'],
    ['steps.checkout-copy', 'Step 2 explanation', 'No added donation, extra form, or opt-in needed.'],
    ['steps.record-title', 'Step 3 heading', 'We record the contribution.'],
    ['steps.record-copy', 'Step 3 explanation', 'The campaign rule applies only while giving is active and the order is eligible.'],
  ], givingHint)
  copy('Eligible treats', [
    ['products.eyebrow', 'Eyebrow', 'A little more purpose'],
    ['products.title', 'Heading', campaign.productsTitle],
    ['products.inactive', 'Inactive campaign notice', 'Purchases do not currently contribute to this campaign.'],
    ['products.sample-note', 'Test product notice', 'Example products \u00b7 test products are not for sale.'],
    ['products.empty', 'No eligible treats notice', 'Eligible treats are not currently available.'],
    ['products.action', 'Shop action', 'Explore all treats'],
  ], 'Keep eligibility and availability driven by the shop. Product photos and details have their own entries.')
})

// Order follows the eight documented sample products, not current stock.
const testProducts = [
  ['chicken', 'Chicken Breast Jerky'], ['beef', 'Beef Jerky'], ['turkey', 'Turkey Jerky'],
  ['salmon', 'Salmon Bites'], ['lamb', 'Lamb Jerky'], ['training', 'Training Bites'],
  ['pumpkin', 'Pumpkin Bites'], ['bundle', 'Weekend Bundle'],
]
const gallery = [
  ['texture', 'Treat texture', 'Show the actual cut, thickness and surface so shoppers can see what is in the bag.'],
  ['pack-angle', 'Package angle', 'Show another angle of the actual approved packaging. Keep product lettering inside the square crop.'],
  ['preparation', 'Preparation detail', 'Show the real preparation or serving setup without implying the sample shows your kitchen.'],
  ['lifestyle', 'Lifestyle photo', 'Show the real product in an everyday setting with permission. Do not imply a review or endorsement.'],
]
export const products = [...testProducts, ['duck', 'Duck Le Queze']].map(([key, name]) => {
  const test = key !== 'duck'
  return page('product-' + key, 'Products', name, '/#shop', ({ image, copy }) => {
    image('Product cover', 'cover', 'Main product photo', test ? 'products/' + key + '.webp' : 'sample-product-packshots.webp', 1200, 1200,
      (test ? 'Replace the test package with the approved product photograph.' : 'No Duck Le Queze photo is bundled; the packaging contact sheet is only a stand-in. Supply the actual product photo.') +
      ' One square master for desktop and mobile. Keep the whole package and its name safely centered for collection cards, Quick View and bag thumbnails.')
    copy('Product cover', [
      ['name', 'Product name', test ? '[TEST] ' + name : name],
      ['cover.alt', 'Cover alt text', test ? 'Illustrative packshot for ' + name : '', 'Describe what is visible in the actual approved cover photo.'],
      ['description', 'Short product description', '', 'Supply the real product description from the product owner; no bundled source copy is available.'],
    ], test ? 'This is a labeled, non-purchasable test product; the example name is not a sale listing.' : 'Product name documented in prior public-catalog QA; no current availability or product facts are assumed.')
    if (test) for (const [slot, title, hint] of gallery) {
      image('Quick View gallery', 'gallery.' + slot, title, 'galleries/' + key + '-' + slot + '-v1.webp', 1200, 1200,
        'Shared square for desktop and mobile Quick View. ' + hint)
      copy('Quick View gallery', [
        ['gallery.' + slot + '.alt', title + ' alt text', 'Illustrative ' + title.toLowerCase() + ' for ' + name],
      ], 'Describe only what is visible in the approved replacement photo.')
    }
    copy('Ingredients and details', [
      ['details.ingredients', 'Ingredient list', '', 'Use the approved product label. Do not infer ingredients from the product name or photograph.'],
      ['details.texture', 'Texture', '', 'Describe the actual treat texture.'],
      ['details.best-for', 'Best for', '', 'Keep serving suggestions factual and free of health claims.'],
      ['details.not-included', 'Not included', '', 'Use only verified exclusions; do not imply an unverified allergen guarantee.'],
      ['details.analysis', 'Guaranteed analysis', '', 'Reference approved figures only. Do not estimate nutrition from the sample artwork.'],
    ])
    copy('Serving and storage', [
      ['care.storage-feeding', 'Storage and feeding guidance', '', 'Supply approved storage and feeding guidance for this product.'],
      ['care.freshness', 'Freshness guidance', '', 'Confirm freshness and shelf-life language before use.'],
    ])
  })
})
