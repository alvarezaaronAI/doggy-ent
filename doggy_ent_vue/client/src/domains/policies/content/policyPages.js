export const POLICY_BUSINESS = Object.freeze({
  name: 'Chase & Evie Co.',
  email: 'info.chasenevie@gmail.com',
  reviewedOn: 'October 20, 2026',
})

export const POLICY_PAGES = Object.freeze({
  privacy: {
    path: '/privacy', label: 'Privacy', title: 'Privacy Policy',
    reviewedOn: 'December 9, 2026', effectiveOn: 'December 9, 2026',
    introduction: 'This policy explains how Chase & Evie Co. handles information when you visit chaseandevie.com, use a shop account, or contact us.',
    sections: [
      { id: 'information', title: 'Information we collect', bullets: [
        'Account details: your name, email address, verification status and the profile details you choose to save. If you use a shop password, we store a password hash, not the readable password.',
        'Optional pet and wishlist details: information you enter about your pet, a private pet photo you upload, saved products and the dates you save them. Pet birthday fields use the month and day, not a birth year.',
        'Checkout and support: information you enter during checkout, including delivery and contact details, and any messages you send us. An interrupted payment can leave a checkout recovery record with those details even if no order is placed. For placed orders we keep the order details, amounts, promotions and payment reference. Card entry goes to Stripe; we do not receive the full card number.',
        'Site and sign-in activity: IP address, browser or device information, session data, and activity or error records used to run and protect the site.',
      ] },
      { id: 'google-sign-in', title: 'When you sign in with Google', paragraphs: [
        'Google sign-in is optional. If you choose it, Google shares basic identity information such as your name, email address, whether Google has verified that address, and a unique Google account identifier. Google can also return a profile picture URL and, for some work or school accounts, an organization domain. We do not save the picture URL in your shop account. We use the organization domain only to help verify the email address.',
        'We store your name, email address, verification status and Google account identifier in the shop account database to create and recognize your account, sign you in and protect access to account information. A verified email can also help us show you eligible guest orders made with that address. We use Google tokens during sign-in but do not keep them in the shop account record. We do not access your Gmail, Google Drive, contacts or calendar, or use Google sign-in information for advertising.',
        'When our hosted monitoring is enabled, Better Auth Infrastructure receives authentication events. These can include your name and email, shop account or session IDs, sign-in method and available browser, network or approximate location information. We use the Better Auth dashboard to monitor and troubleshoot authentication. You can choose to create an email-password account instead, or shop as a guest. Using Google does not subscribe you to marketing.',
      ] },
      { id: 'purpose', title: 'How we use information', paragraphs: [
        'We use information to run accounts, show your own orders and saved details, process checkout and delivery when applicable, answer support questions, and keep the site secure. We may also use records to troubleshoot errors, prevent misuse and meet legal obligations.',
        'Removing a pet from your account deletes the active pet profile and photo; archiving keeps them. Limited activity records can remain without keeping a copy of the removed name, photo or preferences. Marketing preferences are separate from sign-in, security messages and order communications.',
      ] },
      { id: 'providers', title: 'Who processes information', paragraphs: [
        'Vercel hosts the storefront. Railway hosts the API and database. Better Auth handles account authentication and sign-in monitoring. Depending on what you do, Stripe handles payments, Resend delivers emails, and Shippo or a carrier receives information needed for shipping. Google handles the Google sign-in step when you choose it.',
        'These services receive information relevant to their role. We may also disclose information when required by law or to protect the security of the site or its users.',
      ] },
      { id: 'storage', title: 'Cookies, storage and tracking', paragraphs: [
        'We use cookies and browser storage for sign-in, your bag and checkout. Remembering checkout details on your device is optional. We do not install cross-site advertising trackers in the shop application or change these functions in response to browser Do Not Track signals. External service providers may process information under their own privacy policies.',
      ], links: [{ path: '/cookies', label: 'Cookies & storage' }] },
      { id: 'retention', title: 'How long we keep information', paragraphs: [
        'How long we keep a record depends on what it is needed for. Account details support your account while you use it. Some records may need to remain for security, transactions, disputes, legal obligations or backup recovery, even after you remove optional details or make a deletion request.',
      ] },
      { id: 'choices', title: 'Your choices and privacy requests', paragraphs: [
        'You can view and update your profile, change your marketing preference, remove saved products and edit or delete optional pet details in your account. You can clear local shop information in your browser. To revoke the Google connection, remove it in your Google Account. Sign out of the shop separately. Revoking the connection does not itself delete your shop account or any information we already received.',
        'Contact us at the address below to ask to access, correct or delete information, including information from Google. We may ask for enough information to verify that the request is yours. We handle requests under applicable law; some records may need to be kept for the reasons described above.',
      ] },
      { id: 'children-and-changes', title: 'Children and changes to this policy', paragraphs: [
        'The shop is not directed to children under 13. Please contact us if you believe a child has provided personal information through the site.',
        'We will post updates on this page and revise the effective date. If we change how we use information from Google, we will explain the new use and ask for permission before using that information in a new way.',
      ] },
    ],
  },
  terms: {
    path: '/terms', label: 'Terms', title: 'Terms of Service',
    reviewedOn: 'December 9, 2026', effectiveOn: 'December 9, 2026',
    introduction: 'These terms cover browsing chaseandevie.com and using a Chase & Evie Co. account during the store preview.',
    sections: [
      { id: 'site', title: 'The store preview', paragraphs: [
        'You can browse the catalog and use the account features that are available. Products or checkouts marked as tests are not offers for sale. A listing or bag does not reserve stock, and a test order does not create a real purchase. These preview terms do not set shipping, cancellation or return terms for future sales.',
      ] },
      { id: 'account', title: 'Your account', paragraphs: [
        'An account is optional. Use an email you control and keep your sign-in details private. Only access your own account or order information. If you suspect someone else has used your account, contact us using the address below.',
        'When Google sign-in is available, you can choose it instead of signing in by email. It does not automatically connect an existing email-password account. Your Google account remains subject to Google\'s terms. Our Privacy Policy explains what we receive and how we use it.',
      ], links: [{ path: '/privacy', label: 'Privacy Policy' }] },
      { id: 'use', title: 'Using the site responsibly', paragraphs: [
        'Do not impersonate another person, interfere with the site, attempt to access information that is not yours, or submit content you do not have permission to share. We may restrict access when needed to protect the site, customers or their accounts.',
      ] },
      { id: 'giving', title: 'Giving campaigns', paragraphs: [
        'A campaign may describe how qualifying purchases would generate a contribution funded by the shop. A preview or displayed contribution is not proof a payment was made to a partner.',
      ] },
      { id: 'changes', title: 'Updates and consumer rights', paragraphs: [
        'We may update the site and these terms as we prepare for launch. We will post changes here with the applicable date. Nothing in these terms limits rights that cannot be waived under applicable law.',
      ] },
    ],
  },
  cookies: {
    path: '/cookies', label: 'Cookies & storage', title: 'Cookies and your choices',
    introduction: 'Know what keeps your bag, sign-in and checkout working.',
    sections: [
      { id: 'necessary', title: 'Storage for the service you use', paragraphs: ['The shop uses browser storage for your bag and authentication cookies for signed-in features. A guest receipt uses a short-lived access proof in session storage. When payment recovery is enabled, this browser also saves a private checkout-recovery handle for up to seven days so an interrupted payment can be checked without charging again. That handle does not contain card details, your address or the payment provider\'s client secret. Clearing site storage removes guest recovery access but does not cancel or refund a payment. These are not advertising profiles. Some values persist until cleared or until their application-managed expiry.'] },
      { id: 'remember', title: 'Remembering checkout details is optional', paragraphs: ['Guest checkout has an optional save-details choice. When used, contact and delivery fields are saved in this browser for a later checkout. This is separate from marketing permission. On a shared device, leave that choice off and clear saved site data when appropriate. The existing saved-details implementation has no automatic expiry; a dedicated removal control and retention limit are planned.'] },
      { id: 'verification-return', title: 'Returning to checkout after verifying', paragraphs: ['If you create an account during checkout and need to verify your email, the shop keeps a short-lived encrypted copy of your contact and shipping details and delivery choice in this browser. You can restore those details once, in the same browser with the same bag, within 30 minutes after signing up. The copy excludes card details, promo codes and delivery notes. Clearing site data removes the copy. This is separate from choosing to save details for later purchases.'] },
      { id: 'optional', title: 'Analytics and advertising', paragraphs: ['No analytics or advertising tracker was found in the audited application source. This is not a certification of deployment/provider behavior: Stripe, hosting, authentication infrastructure, external images and the Font Awesome CDN need a production network/cookie review. Any future non-essential tracking must be reviewed and gated before it loads. There is nothing to opt into on this page today.'] },
      { id: 'choices', title: 'Managing stored information', paragraphs: ['Browser settings let you inspect or clear site storage. Clearing sign-in cookies signs you out; clearing bag storage removes this browser\'s bag. It does not delete an account or past orders. This information is always available from Cookies & storage in the footer. There is no accept-to-enter popup, and continuing to browse, closing a notice or waiting does not give marketing or optional-tracking consent.'] },
    ],
  },
  shipping: {
    path: '/shipping-returns', label: 'Shipping & returns', title: 'Delivery, returns and a little help',
    introduction: 'The place for clear delivery and return information. Business terms are still being finalized.',
    sections: [
      { id: 'delivery', title: 'Delivery at checkout', paragraphs: ['Checkout shows delivery options and server-calculated shipping for the entered address. Available carrier or store-configured rates depend on configuration. The supported destinations, dispatch schedule and delivery estimates still need approval; this draft does not promise delivery times or free shipping.'] },
      { id: 'tracking', title: 'Following your order', paragraphs: ['A signed-in customer can see their linked orders. When tracking has been added to an order, available tracking information appears with its details. Order emails are sent through an explicit admin workflow, not automatically by every status change.'] },
      { id: 'returns', title: 'Returns, refunds and damaged orders', paragraphs: ['Return eligibility for pet treats, reporting deadlines, return postage, damaged-item evidence and refund timing are awaiting approval. Contact the shop with the order reference and a short explanation. Do not include payment credentials. This draft does not restrict applicable consumer rights.'] },
      { id: 'approval', title: 'Before this policy is published', bullets: ['Confirm supported destinations, handling times and carrier/fallback rates.', 'Approve food-safety return handling, cancellations, damaged/lost order remedies and refund times.', 'Review the in-account issue window against the final policy and regional rights; a software window must not be presented as the full legal remedy.'] },
    ],
  },
  contact: {
    path: '/contact', label: 'Contact', title: 'Here to help',
    introduction: 'Questions about an order, your account or your information? Get in touch.',
    sections: [
      { id: 'order-help', title: 'Help with an order', paragraphs: ['Include the order reference and a short description so we can find the right context. Signed-in customers can also open eligible order issues from their order details. Email remains available for guest orders and issues outside that in-account flow.'] },
      { id: 'safe', title: 'Keep your details safe', paragraphs: ['Never email a password, full card number, security code or sign-in/reset link. We can discuss a safe way to confirm ownership when needed.'] },
      { id: 'privacy', title: 'Privacy and accessibility questions', paragraphs: ['Use the same contact for a privacy request or an accessibility problem. Tell us which page or action needs help without sending sensitive account details. Response hours, a dedicated support address and formal request procedures are still being finalized.'] },
    ],
  },
  accessibility: {
    path: '/accessibility', label: 'Accessibility', title: 'A shop that is easier to use',
    introduction: 'An accessibility contact and a statement of work in progress, not a certification.',
    sections: [
      { id: 'approach', title: 'Our direction', paragraphs: ['The project uses keyboard focus styles, labelled controls, responsive layouts and reduced-motion behavior. A complete assistive-technology and accessibility audit has not been certified.'] },
      { id: 'feedback', title: 'Tell us about a barrier', paragraphs: ['Contact the shop with the page, what you were trying to do and the issue you encountered. Device or assistive-technology details may help, but are optional. Do not send passwords or private payment details.'] },
      { id: 'review', title: 'Still to verify', bullets: ['Keyboard navigation and focus through dialogs, bag and checkout.', 'Screen-reader labels, validation and announcements.', 'Contrast, text resizing, mobile layouts and payment-provider accessibility.'] },
    ],
  },
})
