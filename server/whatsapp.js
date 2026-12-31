/**
 * Automated WhatsApp Business reminder dispatcher supporting:
 * - Interakt (WHATSAPP_PROVIDER=interakt, WHATSAPP_API_KEY)
 * - Gupshup (WHATSAPP_PROVIDER=gupshup, WHATSAPP_API_KEY, GUPSHUP_SOURCE, GUPSHUP_APP_NAME)
 * - Twilio (WHATSAPP_PROVIDER=twilio, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM)
 * - Generic webhook (ALERT_WEBHOOK_URL)
 * Falls back gracefully to 'queued_dry_run' with a ready wa.me deep link.
 */
export function normalizeIndianPhone(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits
}

export async function dispatchWhatsAppMessage({ phone, message, storeName }) {
  const normalized = normalizeIndianPhone(phone)
  const provider = (process.env.WHATSAPP_PROVIDER || '').toLowerCase().trim()
  const waMeUrl = `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`

  try {
    if (provider === 'interakt' && process.env.WHATSAPP_API_KEY && normalized) {
      const res = await fetch('https://api.interakt.ai/v1/public/message/', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${process.env.WHATSAPP_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: normalized.replace(/^91/, ''),
          type: 'Template',
          callbackData: storeName || 'up-pharmacomply',
          template: {
            name: process.env.INTERAKT_TEMPLATE_NAME || 'stock_update_reminder',
            languageCode: 'en',
            bodyValues: [storeName || 'Pharmacy', message],
          },
        }),
      })
      return { provider: 'interakt', deliveryStatus: res.ok ? 'sent' : 'failed', waMeUrl }
    }

    if (provider === 'gupshup' && process.env.WHATSAPP_API_KEY && normalized) {
      const form = new URLSearchParams({
        channel: 'whatsapp',
        source: process.env.GUPSHUP_SOURCE || '',
        destination: normalized,
        'src.name': process.env.GUPSHUP_APP_NAME || 'UPPharmaComply',
        message: JSON.stringify({ type: 'text', text: message }),
      })
      const res = await fetch('https://api.gupshup.io/wa/api/v1/msg', {
        method: 'POST',
        headers: {
          apikey: process.env.WHATSAPP_API_KEY,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
      })
      return { provider: 'gupshup', deliveryStatus: res.ok ? 'sent' : 'failed', waMeUrl }
    }

    if (
      provider === 'twilio' &&
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_WHATSAPP_FROM &&
      normalized
    ) {
      const creds = Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString('base64')
      const form = new URLSearchParams({
        From: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
        To: `whatsapp:+${normalized}`,
        Body: message,
      })
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${creds}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form,
        }
      )
      return { provider: 'twilio', deliveryStatus: res.ok ? 'sent' : 'failed', waMeUrl }
    }

    if (process.env.ALERT_WEBHOOK_URL) {
      const res = await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel: 'whatsapp', phone: normalized, storeName, message }),
      })
      return { provider: 'webhook', deliveryStatus: res.ok ? 'sent' : 'failed', waMeUrl }
    }
  } catch (err) {
    console.error('WhatsApp dispatch error:', err.message)
    return { provider: provider || 'dry-run', deliveryStatus: 'failed', waMeUrl }
  }

  return { provider: 'dry-run', deliveryStatus: 'queued_dry_run', waMeUrl }
}
