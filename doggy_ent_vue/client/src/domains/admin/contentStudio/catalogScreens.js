import { CHECKOUT_PRESENTATION, CONFIRMATION_PRESENTATION } from '../../storefront/content/commercePresentation.js'
import { POLICY_BUSINESS, POLICY_PAGES } from '../../policies/content/policyPages.js'
import { PAGE_RECOVERY } from '../../../shared/content/pageRecovery.js'
import { page } from './catalogFields.js'

const commerceHint = 'Edit the wording only. Keep totals, delivery rates, payment status and eligibility tied to the actual checkout.'
const accountHint = 'Static interface wording only. Do not use actual account details, credentials or links sent to customers.'
const securityHint = 'Keep feedback account-neutral and do not promise email delivery. Never include a password or a private sign-in, verification or reset link.'
const policyHint = 'Source copy for review. Confirm any replacement with the owner and check that it reflects actual shop practices before publication.'
const screen = (id, group, title, path, blocks, hint = accountHint) =>
  page(id, group, title, path, ({ copy }) => {
    for (const [section, rows] of blocks) copy(section, rows, hint)
  })
const account = (id, title, suffix, blocks) => screen(id, 'Account', title, '/account' + suffix, blocks)

const bag = screen('bag', 'Shopping', 'Shopping bag', '/#shop', [
  ['Bag drawer', [
    ['eyebrow', 'Eyebrow', 'Your Cart'],
    ['title', 'Drawer heading', 'Bag Summary'],
    ['empty.title', 'Empty heading', 'Your cart is empty'],
    ['empty.body', 'Empty description', 'Find something good for your pup.'],
    ['empty.action', 'Shop action', 'Shop Treats'],
  ]],
  ['Cost summary', [
    ['subtotal', 'Subtotal label', 'Subtotal'],
    ['delivery-note', 'Delivery amount note', 'Calculated at checkout'],
    ['stock-limit', 'Quantity limit note', 'Maximum available quantity reached'],
  ]],
], commerceHint)

const checkout = screen('checkout', 'Shopping', 'Checkout', '/checkout', [
  ['Checkout introduction', [
    ['title', 'Page heading', CHECKOUT_PRESENTATION.title],
    ['intro', 'Introduction', CHECKOUT_PRESENTATION.introduction],
    ['security', 'Payment provider note', 'Secure payment with Stripe'],
  ]],
  ['Contact and guest checkout', [
    ['contact.title', 'Heading', 'Contact'],
    ['contact.purpose', 'Email purpose', 'Your receipt and order updates use this email when our team sends them.'],
    ['contact.guest', 'Guest checkout message', 'Guest checkout is ready. Sign in or create an account for order history and faster future checkout.'],
    ['contact.email', 'Email field label', 'Email address'],
    ['contact.phone', 'Phone field label', 'Phone number'],
    ['contact.notes', 'Delivery notes label', 'Delivery notes'],
    ['contact.remember', 'Remember details choice', 'Save my information for faster checkout next time.', 'Keep this optional and separate from marketing.'],
    ['contact.marketing', 'Marketing choice', 'Email me exclusive offers, new drops, and rewards updates.', 'Existing opt-in wording only. Confirm purpose and terms before changing it; do not add offers or default consent.'],
  ]],
  ['Shipping address', [
    ['shipping.title', 'Heading', 'Shipping address'],
    ['shipping.intro', 'Introduction', 'Where should we send your treats?'],
    ['shipping.region', 'Country or region label', 'Country / region'],
    ['shipping.destination', 'Destination note', 'Shipping is available to the 50 US states and District of Columbia only.', 'Check against current supported destinations; this does not approve a new region.'],
    ['shipping.first-name', 'First name label', 'First name'],
    ['shipping.last-name', 'Last name label', 'Last name'],
    ['shipping.street', 'Street address label', 'Street address'],
    ['shipping.unit', 'Apartment or unit label', 'Apartment, suite or unit'],
    ['shipping.city', 'City label', 'City'],
    ['shipping.state', 'State label', 'State'],
    ['shipping.review', 'Address review note', 'Please check the recipient, street and postal code before paying.'],
  ]],
  ['Delivery and payment', [
    ['delivery.title', 'Delivery heading', 'Delivery'],
    ['payment.title', 'Payment heading', 'Payment'],
    ['payment.card', 'Card payment label', 'Pay by card'],
    ['payment.security', 'Card processing explanation', 'Your card details are encrypted and processed by Stripe.'],
    ['payment.recovery-cancel', 'Unpaid attempt cancellation prompt', 'Cancel this unpaid payment attempt? Your bag stays unchanged.'],
  ]],
  ['Order summary', [
    ['summary.title', 'Summary heading', 'Order summary'],
    ['summary.bag', 'Bag disclosure label', 'Your bag'],
    ['summary.empty', 'Empty bag note', 'Your bag is empty. Return to the shop to add treats.'],
    ['summary.promo', 'Promo heading', 'Promo code'],
    ['summary.promo-placeholder', 'Promo field placeholder', 'Enter promo code'],
    ['summary.subtotal', 'Subtotal label', 'Items subtotal'],
    ['summary.discounted', 'Discounted subtotal label', 'Items after discount'],
    ['summary.tax', 'Estimated tax label', 'Estimated tax'],
    ['summary.estimate', 'Estimated total label', 'Estimated total'],
    ['summary.total', 'Confirmed total label', 'Order total'],
  ]],
], commerceHint)

const orderSuccess = screen('order-success', 'Shopping', 'Order confirmation', '/order-success/:orderId', [
  ['Confirmation', [
    ['title', 'Paid order heading', CONFIRMATION_PRESENTATION.title],
    ['intro', 'Paid order introduction', CONFIRMATION_PRESENTATION.introduction],
    ['unpaid.title', 'Other order states heading', 'Your order details'],
    ['total', 'Total paid label', 'Total paid'],
    ['shop-action', 'Continue shopping action', 'Continue shopping'],
  ]],
  ['Receipt and updates', [
    ['receipt.title', 'Receipt heading', 'Your receipt & updates'],
    ['receipt.account', 'Signed-in history note', 'This order is available in your account history.'],
    ['receipt.shipping', 'Shipping details heading', 'Shipping to'],
  ]],
  ['What happens next', [
    ['next.title', 'Next steps heading', CONFIRMATION_PRESENTATION.nextTitle],
    ['next.body', 'Next steps description', CONFIRMATION_PRESENTATION.nextText],
  ]],
  ['Order help', [
    ['help.title', 'Help heading', CONFIRMATION_PRESENTATION.helpTitle],
    ['help.body', 'Help description', CONFIRMATION_PRESENTATION.helpText],
    ['help.action', 'Help action', CONFIRMATION_PRESENTATION.helpLabel],
  ]],
], 'Keep this tied to verified order state. Do not claim a receipt was delivered or that an order has shipped.')

const authScreens = [
  account('account-sign-in', 'Sign in', '/sign-in', [
    ['Sign-in form', [
      ['title', 'Heading', 'Welcome back'],
      ['intro', 'Introduction', 'Your orders, your details, and a little less typing next time.'],
      ['email.label', 'Email field label', 'Email address'],
      ['email.hint', 'Email field help', 'Use the email address you created your account with.'],
      ['password.label', 'Password field label', 'Password'],
      ['password.hint', 'Password field help', 'Your password is case-sensitive.'],
      ['submit', 'Sign-in action', 'Sign in'],
      ['forgot', 'Recovery action', 'Forgot your password?'],
      ['create', 'Create account action', 'Create an account'],
      ['verify', 'Verification action', 'Request a new verification link'],
    ]],
    ['Google sign-in', [
      ['google.action', 'Google button label', 'Sign in with Google'],
      ['google.disclosure', 'Privacy disclosure', 'Google shares basic account details to sign you in.'],
      ['google.privacy', 'Privacy link label', 'Google sign-in privacy'],
      ['google.fallback', 'Email alternative label', 'or use email'],
    ]],
    ['Checkout sign-in dialog', [
      ['checkout.submit', 'Return action', 'Sign in & return to checkout'],
      ['checkout.guest', 'Guest action', 'Continue as a guest'],
      ['checkout.optional', 'Optional account note', 'An account is always optional.'],
      ['checkout.bag', 'Bag reassurance', 'Your bag stays with you'],
    ]],
  ]),
  account('account-create', 'Create account', '/create', [
    ['Signup form', [
      ['title', 'Heading', 'Make yourself at home'],
      ['intro', 'Introduction', 'A little less typing next time. Your orders and details, together.'],
      ['first-name', 'First name label', 'First name'],
      ['middle-name', 'Optional middle name label', 'Middle name'],
      ['last-name', 'Optional last name label', 'Last name'],
      ['email', 'Email label', 'Email address'],
      ['email.confirm', 'Confirm email label', 'Confirm email address'],
      ['password', 'Password label', 'Password'],
      ['password.confirm', 'Confirm password label', 'Confirm password'],
      ['privacy', 'Marketing separation', 'Your account does not sign you up for marketing.'],
    ]],
    ['Review and create', [
      ['review.action', 'Open review action', 'Review your details'],
      ['review.title', 'Heading', 'Check your details'],
      ['review.intro', 'Introduction', 'One last look before we create your account.'],
      ['review.reassurance', 'Review reassurance', 'Your password stays private. No order is placed, and your bag is unchanged.'],
      ['review.edit', 'Edit action', 'Edit details'],
      ['review.confirm', 'Confirmation action', 'Confirm & create account'],
    ]],
    ['Verification pending', [
      ['pending.title', 'Heading', 'Check your email'],
      ['pending.intro', 'Next step', 'Verify your email before signing in.', securityHint],
      ['pending.sign-in', 'Sign-in action', 'Already verified? Sign in'],
      ['pending.shop', 'Continue shopping action', 'Keep shopping'],
      ['pending.guest', 'Continue as guest action', 'Continue as a guest'],
    ]],
  ]),
  screen('account-forgot-password', 'Account', 'Forgot password', '/account/forgot-password', [
    ['Request reset', [
      ['title', 'Heading', "Let's get you back in"],
      ['intro', 'Introduction', 'Enter your sign-in email to request a secure password reset link.'],
      ['email', 'Email label', 'Email address'],
      ['submit', 'Reset request action', 'Send reset link'],
      ['unavailable', 'Unavailable recovery notice', 'Password reset email is not available right now.'],
      ['back', 'Sign-in action', 'Back to sign in'],
    ]],
    ['Request feedback', [
      ['received.title', 'Heading', 'Request received'],
      ['received.body', 'Account-neutral response', 'If an account uses that email, we will try to send a reset link. Check your inbox and spam folder. For your privacy, we do not confirm whether an account exists.'],
    ]],
  ], securityHint),
  screen('account-reset-password', 'Account', 'Reset password', '/account/reset-password', [
    ['Choose a new password', [
      ['title', 'Heading', 'Choose a new password'],
      ['intro', 'Introduction', 'Keep your account yours with a unique password.'],
      ['password', 'New password label', 'New password'],
      ['submit', 'Save action', 'Save new password'],
      ['invalid', 'Invalid link notice', 'This reset link is missing or no longer valid.'],
      ['retry', 'Replacement link action', 'Request a new link'],
    ]],
    ['Password updated', [
      ['success.title', 'Heading', 'Password updated'],
      ['success.body', 'Success message', 'Sign in with your new password to continue. Your previous sign-in sessions have been ended for security.'],
      ['success.action', 'Sign-in action', 'Sign in with your new password'],
    ]],
  ], securityHint),
  screen('account-verify-email', 'Account', 'Verify email', '/account/verify-email', [
    ['Email verification', [
      ['title', 'Heading', 'Verify your email'],
      ['intro', 'Introduction', 'Confirm your email address to activate your Chase & Evie Co. account.'],
      ['invalid', 'Invalid link notice', 'This link is invalid or expired. Request a fresh one below.'],
      ['resend', 'Replacement link guidance', 'Use the email address from signup to request a fresh link.'],
      ['retry', 'Retry message', 'We could not verify your email right now. Please try again.'],
    ]],
    ['Email verified', [
      ['verified.title', 'Success heading', 'Email verified'],
      ['verified.checkout', 'Checkout return message', 'Your account is ready. Sign in to pick up where you left off at checkout.'],
    ]],
  ], securityHint),
]

const profileScreens = [
  account('account', 'Account overview', '', [
    ['Overview', [
      ['title', 'Greeting without customer name', 'Welcome back.'],
      ['intro', 'Introduction', 'A little less to manage. More time for good company.'],
      ['orders.title', 'Orders heading', 'Recent orders'],
      ['essentials.title', 'Essentials heading', 'Your essentials'],
      ['essentials.address', 'Shipping address label', 'Default shipping address'],
      ['help.title', 'Help heading', 'A helping hand'],
      ['help.body', 'Help introduction', 'Your order questions and replies stay together.'],
    ]],
  ]),
  account('account-profile', 'Profile', '/profile', [
    ['Profile', [
      ['title', 'Heading', 'Your profile'],
      ['intro', 'Introduction', 'The essentials, all in one place.'],
      ['details.title', 'Personal details heading', 'Personal details'],
    ]],
    ['Preferences and security', [
      ['preferences.title', 'Communications heading', 'Communication preferences'],
      ['security.title', 'Security heading', 'Sign-in & security'],
      ['security.intro', 'Security introduction', 'Keep your account details safe.'],
    ]],
  ]),
  page('account-pets', 'Account', 'Your pack', '/account/pets', ({ image, copy }) => {
    copy('Your pack', [
      ['title', 'Heading', 'Your pack'],
      ['intro', 'Introduction', 'The ones you shop for, all in one place.'],
      ['optional', 'Optional profile note', 'Sharing pet details is optional. Your account and checkout work without them.'],
      ['archive', 'Archive and removal explanation', 'Archive keeps a profile for later. Removing details deletes its saved preferences and private photo. Limited dated account activity remains for account security and later review.'],
    ], 'Keep pet details optional. Describe what the shop does with them accurately; do not introduce incentives or medical claims.')
    image('Pet editor', 'photo', 'Illustration before a pet photo is added', 'labrador-portrait-template.webp', 900, 600,
      'Shared 3:2 frame. Replace only the illustration displayed before upload, never with a real customer pet photo.')
    copy('Pet editor', [
      ['editor.title', 'Heading', 'Meet your newest pack member'],
      ['editor.intro', 'Introduction', 'Only a nickname is needed. Add the details that help us get to know your pet; you can skip the rest.'],
      ['editor.photo', 'Photo heading', 'Their photo'],
      ['editor.photo-privacy', 'Photo privacy note', 'A clear photo of your pet. Private to your account, never added to the public image library.'],
      ['editor.nickname', 'Nickname label', 'Pet nickname'],
      ['editor.stage', 'Life stage label', 'Life stage'],
      ['editor.size', 'Size label', 'Size'],
      ['editor.weight', 'Weight label', 'Current weight'],
      ['editor.proteins', 'Protein preferences label', 'Favourite proteins'],
      ['editor.occasions', 'Treat occasions label', 'What are treats for?'],
    ], 'Use static labels only. The preview never needs a real pet profile, photo or account data.')
  }),
  account('account-addresses', 'Addresses', '/addresses', [
    ['Saved addresses', [
      ['title', 'Heading', 'Your addresses'],
      ['intro', 'Introduction', 'A familiar place for your next delivery.'],
      ['default.title', 'Default address heading', 'Default shipping address'],
      ['default.empty', 'Empty state', 'No shipping address saved yet.'],
      ['more.title', 'Additional addresses heading', 'More places, less typing'],
    ]],
  ]),
  account('account-orders', 'Orders', '/orders', [
    ['Order history', [
      ['title', 'Heading', 'Your orders'],
      ['intro', 'Introduction', 'Find an order, check its status, or get help.'],
      ['search', 'Search placeholder', 'Order number or product'],
      ['status', 'Status filter label', 'Status'],
      ['empty', 'Empty history heading', 'Your order history starts here'],
      ['no-matches', 'No matches heading', 'No matching orders'],
    ]],
  ]),
  account('account-order-detail', 'Order detail', '/orders/:reference', [
    ['Order detail', [
      ['title', 'Heading', 'Order details'],
      ['shipping.title', 'Shipping heading', 'Shipping to'],
      ['shipping.unavailable', 'Unavailable shipping details', 'Shipping details unavailable.'],
      ['help.title', 'Order help heading', 'Need help with this order?'],
    ]],
  ]),
  account('account-help', 'Order help', '/help', [
    ['Order help', [
      ['title', 'Heading', 'Order help'],
      ['intro', 'Introduction', 'Your order questions, kept together.'],
      ['start.title', 'Start help heading', 'Need help with an order?'],
      ['start.intro', 'Order selection guidance', 'Choose your order so its details come with you.'],
      ['cases.title', 'Cases heading', 'Your cases'],
      ['messages.title', 'Message center heading', 'General message center'],
    ]],
  ]),
  account('account-rewards', 'Rewards placeholder', '/rewards', [
    ['Rewards placeholder', [
      ['title', 'Heading', 'Good things ahead', 'Keep it a future placeholder; do not promise a reward, discount or enrollment.'],
      ['label', 'Card heading', 'Rewards'],
    ]],
  ]),
  account('account-wishlist', 'Wishlist', '/wishlist', [
    ['Wishlist', [
      ['eyebrow', 'Eyebrow', 'Saved for later'],
      ['title', 'Heading', 'Your wishlist'],
      ['intro', 'Introduction', 'Your favourite treats, all in one place. Saving does not reserve stock or lock a price.'],
      ['empty.title', 'Empty heading', 'A little list of favourites'],
      ['empty.body', 'Empty message', 'No favourites yet. Find something they will love.'],
      ['unavailable', 'Unavailable item heading', 'This treat is unavailable'],
    ]],
  ]),
]

const policies = Object.entries(POLICY_PAGES).map(([key, policy]) =>
  page(key === 'shipping' ? 'shipping-returns' : key, 'Shop information', policy.label, policy.path, ({ copy }) => {
    copy('Introduction', [
      ['title', 'Page heading', policy.title],
      ['intro', 'Introduction', policy.introduction],
      ['navigation-label', 'Shop information link', policy.label],
      ['operator', 'Public operator name', POLICY_BUSINESS.name],
      ...(!policy.effectiveOn ? [['draft-note', 'Draft notice', 'Draft for review. Not yet an effective policy.']] : []),
    ], policyHint)
    for (const section of policy.sections) {
      copy(section.title, [
        [section.id + '.title', 'Section heading', section.title],
        ...(section.paragraphs || []).map((sample, i) => [section.id + '.paragraph-' + (i + 1), 'Paragraph ' + (i + 1), sample]),
        ...(section.bullets || []).map((sample, i) => [section.id + '.bullet-' + (i + 1), 'Bullet ' + (i + 1), sample]),
        ...(section.links || []).map((link, i) => [section.id + '.link-' + (i + 1), 'Related link label', link.label]),
      ], policyHint)
    }
    if (key === 'cookies') copy('Current storage settings', [
      ['settings.title', 'Heading', 'Current storage settings'],
      ['settings.necessary', 'Bag and sign-in label', 'Bag and sign-in'],
      ['settings.remember', 'Remember details label', 'Remember checkout details'],
      ['settings.analytics', 'Analytics and advertising label', 'Shop analytics & advertising'],
      ['settings.note', 'Consent note', 'No optional tracking choice is being collected. This is not a marketing consent form.'],
    ], policyHint)
    copy('Policy contact', [
      ['contact.title', 'Contact heading', 'Questions? Talk to us.'],
      ['contact.email', 'Public contact address', POLICY_BUSINESS.email],
      ['contact.safety', 'Contact safety note', 'Please do not send passwords or private payment details.'],
    ], policyHint)
  }))

const recovery = page('not-found', 'Storefront', 'Page recovery', '/:pathMatch(.*)*', ({ image, copy }) => {
  image('Recovery photograph', 'photo', 'Trail photo', 'labradors-recovery-trail-v1.webp', 1200, 900,
    'Shared 4:3 frame across missing-page, connection and order-recovery screens. Keep both dogs and the trail visible.')
  copy('Recovery photograph', [
    ['photo.alt', 'Alt text', 'Illustrative black and chocolate Labradors beside a blank trail sign'],
    ['photo.caption', 'Illustration label', 'Illustrative photograph'],
  ], 'Describe the actual replacement photo and avoid identifying a template dog as Chase or Evie.')
  for (const [key, state] of Object.entries(PAGE_RECOVERY)) {
    copy(state.label, [
      [key + '.label', 'Eyebrow', state.label],
      [key + '.title', 'Heading', state.title],
      [key + '.description', 'Explanation', state.description],
      [key + '.aside', 'Photograph caption', state.aside],
    ], 'Keep the next step clear. For interrupted orders, never suggest paying again just to recover an order.')
  }
})

export const shopScreens = [bag, checkout, orderSuccess, ...authScreens, ...profileScreens, ...policies, recovery]
