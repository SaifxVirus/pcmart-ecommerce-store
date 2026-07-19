import { buildTransportConfig } from '../utils/mailer.js'

describe('Mailer configuration', () => {
  it('builds a provider-based SMTP transport config', () => {
    const config = buildTransportConfig({
      EMAIL_SERVICE: 'gmail',
      EMAIL_USER: 'user@gmail.com',
      EMAIL_PASS: 'app-password',
    })

    expect(config).toMatchObject({
      service: 'gmail',
      auth: { user: 'user@gmail.com', pass: 'app-password' },
    })
  })

  it('builds a host-based SMTP transport config', () => {
    const config = buildTransportConfig({
      EMAIL_HOST: 'smtp.office365.com',
      EMAIL_PORT: '587',
      EMAIL_USER: 'user@outlook.com',
      EMAIL_PASS: 'secret',
      EMAIL_SECURE: 'false',
      EMAIL_IGNORE_TLS: 'true',
    })

    expect(config).toMatchObject({
      host: 'smtp.office365.com',
      port: 587,
      secure: false,
      auth: { user: 'user@outlook.com', pass: 'secret' },
      ignoreTLS: true,
    })
  })
})
