import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

export function buildTransportConfig(overrides = {}) {
  const emailHost = overrides.EMAIL_HOST ?? env.EMAIL_HOST
  const emailPort = overrides.EMAIL_PORT ?? env.EMAIL_PORT
  const emailUser = overrides.EMAIL_USER ?? env.EMAIL_USER
  const emailPass = overrides.EMAIL_PASS ?? env.EMAIL_PASS
  const emailService = overrides.EMAIL_SERVICE ?? env.EMAIL_SERVICE
  const emailSecure = overrides.EMAIL_SECURE ?? env.EMAIL_SECURE
  const emailIgnoreTls = overrides.EMAIL_IGNORE_TLS ?? env.EMAIL_IGNORE_TLS

  const config = {}

  if (emailService) {
    config.service = emailService
  } else if (emailHost) {
    config.host = emailHost
    config.port = Number(emailPort) || 587
    config.secure = String(emailSecure).toLowerCase() === 'true'
    config.ignoreTLS = String(emailIgnoreTls).toLowerCase() === 'true'
  }

  if (emailUser && emailPass) {
    config.auth = { user: emailUser, pass: emailPass }
  }

  return config
}

const transporter = nodemailer.createTransport(buildTransportConfig())

function isReadyForSend(overrides = {}) {
  const emailHost = overrides.EMAIL_HOST ?? env.EMAIL_HOST
  const emailService = overrides.EMAIL_SERVICE ?? env.EMAIL_SERVICE
  const emailUser = overrides.EMAIL_USER ?? env.EMAIL_USER
  const emailPass = overrides.EMAIL_PASS ?? env.EMAIL_PASS

  if (!emailHost && !emailService) {
    return false
  }

  if (emailService) {
    return Boolean(emailUser && emailPass)
  }

  return true
}

export async function sendWelcomeEmail(to, name) {
  if (!isReadyForSend()) {
    console.warn('Welcome email skipped: SMTP credentials are not configured.')
    return
  }

  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM || env.EMAIL_USER || 'no-reply@pcmart.local',
      to,
      subject: 'Welcome to PCMart',
      text: `Hello ${name},\n\nWelcome to PCMart! Your account has been created successfully.\n\nHappy shopping,\nThe PCMart Team`,
    })
  } catch (error) {
    console.warn('Welcome email could not be sent:', error?.message || error)
  }
}

export function getEmailConfigStatus() {
  return {
    configured: Boolean(env.EMAIL_HOST || env.EMAIL_SERVICE),
    ready: isReadyForSend(),
    host: Boolean(env.EMAIL_HOST),
    service: Boolean(env.EMAIL_SERVICE),
    user: Boolean(env.EMAIL_USER),
    pass: Boolean(env.EMAIL_PASS),
  }
}
