import axios from 'axios'
import fs from 'fs'

const ZAPSIGN_API_URL = process.env.ZAPSIGN_API_URL || 'https://api.zapsign.com.br/api/v1'
const ZAPSIGN_API_TOKEN = process.env.ZAPSIGN_API_TOKEN || ''

interface ZapSignSigner {
  name: string
  email: string
  phone_country: string
  phone_number: string
  auth_mode: string
  send_automatic_email: boolean
  send_automatic_whatsapp: boolean
}

interface ZapSignDocument {
  name: string
  url_pdf?: string
  base64_pdf?: string
  signers: ZapSignSigner[]
  send_automatic_email: boolean
  lang: string
  disable_signer_emails: boolean
}

export async function sendToZapSign(
  pdfPath: string,
  documentName: string,
  signers: Array<{ name: string; email: string; phone?: string }>
) {
  const pdfBase64 = fs.readFileSync(pdfPath).toString('base64')

  const payload: ZapSignDocument = {
    name: documentName,
    base64_pdf: pdfBase64,
    send_automatic_email: true,
    lang: 'pt-br',
    disable_signer_emails: false,
    signers: signers.map(signer => ({
      name: signer.name,
      email: signer.email,
      phone_country: '55',
      phone_number: signer.phone?.replace(/\D/g, '') || '',
      auth_mode: 'assinaturaTela',
      send_automatic_email: true,
      send_automatic_whatsapp: false,
    })),
  }

  const response = await axios.post(`${ZAPSIGN_API_URL}/docs/`, payload, {
    headers: {
      Authorization: `Bearer ${ZAPSIGN_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
  })

  return {
    zapSignId: response.data.token,
    zapSignUrl: response.data.signers?.[0]?.sign_url,
    signers: response.data.signers,
  }
}

export async function getDocumentStatus(zapSignId: string) {
  const response = await axios.get(`${ZAPSIGN_API_URL}/docs/${zapSignId}/`, {
    headers: {
      Authorization: `Bearer ${ZAPSIGN_API_TOKEN}`,
    },
  })
  return response.data
}
