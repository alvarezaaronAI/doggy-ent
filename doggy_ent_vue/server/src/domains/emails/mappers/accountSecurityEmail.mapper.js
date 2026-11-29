import { EMAIL_EVENTS } from '../constants/emailEvents.constants.js'
import { getOrderEmailPresentation } from '../utils/orderEmailPresentation.js'

const copy = {
  [EMAIL_EVENTS.PASSWORD_RESET]: {
    subject: 'Reset your Chase & Evie Co. password',
    heading: 'Choose a new password',
    body: 'We received a request to reset your password. Use the button below to choose a new one.',
    action: 'Reset password',
    note: 'This link expires and can only be used once. If you did not request a reset, you can ignore this email.',
  },
  [EMAIL_EVENTS.ACCOUNT_VERIFICATION]: {
    subject: 'Verify your Chase & Evie Co. email',
    heading: "Let's verify your email",
    body: 'Thanks for joining Chase & Evie Co. Confirm that this is the right address for your account.',
    action: 'Verify my email',
    note: 'This link expires in 30 minutes. If you did not create an account, you can ignore this email.',
  },
}

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;')

function actionUrl(value) {
  const url = new URL(value)
  if (url.username || url.password || (url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
    throw new Error('Account email requires a secure action link.')
  }
  return url.href
}

export function renderAccountSecurityEmail(payload) {
  const message = copy[payload.event === EMAIL_EVENTS.EMAIL_VERIFICATION ? EMAIL_EVENTS.ACCOUNT_VERIFICATION : payload.event]
  const link = actionUrl(payload.actionUrl)
  const greeting = `Hi ${payload.customerName || 'there'},`
  const { assetBaseUrl } = getOrderEmailPresentation()
  const asset = name => escape(`${assetBaseUrl}/${name}.png`)
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(message.subject)}</title></head>
<body style="margin:0;background:#f5f6f8;color:#303b34;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f5f6f8"><tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="640" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:640px;table-layout:fixed;overflow-wrap:anywhere;word-break:break-word;border:1px solid #e2e5e9;border-top:4px solid #F2DE5C;border-radius:8px;">
  <tr><td ${assetBaseUrl ? `background="${asset('monogram')}"` : ''} height="64" bgcolor="#F3E8D2" aria-hidden="true" style="background-repeat:repeat;background-size:320px 320px;font-size:0;">&nbsp;</td></tr>
  <tr><td style="padding:22px 24px;border-bottom:1px solid #e2e5e9;">
    <p style="margin:0;color:#6A3C2B;font-size:22px;line-height:30px;font-weight:700;">${assetBaseUrl ? `<img src="${asset('paw')}" width="22" height="22" alt="" style="vertical-align:middle;margin-right:10px;">` : ''}Chase &amp; Evie Co.</p>
    <p style="margin:6px 0 0;color:#59636c;font-size:13px;line-height:20px;">Good treats. Good company.</p>
  </td></tr>
  <tr><td style="padding:26px 24px 28px;">
    <p style="margin:0 0 10px;color:#2F57B7;font-size:13px;line-height:21px;font-weight:700;">Account security</p>
    <h1 style="margin:0 0 18px;color:#6A3C2B;font-size:28px;line-height:36px;">${escape(message.heading)}</h1>
    <p style="margin:0 0 8px;font-size:16px;line-height:26px;">${escape(greeting)}</p>
    <p style="margin:0 0 20px;font-size:16px;line-height:26px;">${escape(message.body)}</p>
    <table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#2F57B7" style="border-radius:4px;"><a data-disable-tracking="true" href="${escape(link)}" style="display:inline-block;padding:13px 19px;color:#ffffff;font-weight:700;line-height:22px;text-decoration:underline;">${escape(message.action)}</a></td></tr></table>
    <p style="margin:20px 0 0;color:#59636c;font-size:14px;line-height:22px;">${escape(message.note)}</p>
  </td></tr>
  <tr><td style="padding:20px 24px;border-top:1px solid #e2e5e9;color:#6A3C2B;font-size:14px;line-height:23px;font-weight:700;">With care,<br>Chase &amp; Evie Co.</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`
  return { subject: message.subject, html, text: [
    'Chase & Evie Co.', message.heading, greeting, message.body,
    `${message.action}: ${link}`, message.note, 'With care,\nChase & Evie Co.',
  ].join('\n\n') }
}
