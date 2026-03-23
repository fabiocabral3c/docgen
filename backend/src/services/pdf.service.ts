import puppeteer from 'puppeteer'
import path from 'path'
import fs from 'fs'

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'

export async function generatePDF(htmlContent: string, filename: string): Promise<string> {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  })

  try {
    const page = await browser.newPage()

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

          * { margin: 0; padding: 0; box-sizing: border-box; }

          body {
            font-family: 'Inter', Arial, sans-serif;
            font-size: 12pt;
            line-height: 1.6;
            color: #1a1a1a;
            padding: 40px 50px;
          }

          .document-header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #e5e7eb;
          }

          h1 { font-size: 18pt; color: #1f2937; margin-bottom: 8px; }
          h2 { font-size: 14pt; color: #374151; margin: 20px 0 10px; }
          h3 { font-size: 12pt; color: #4b5563; margin: 16px 0 8px; }

          p { margin-bottom: 10px; text-align: justify; }

          .section {
            margin-bottom: 20px;
          }

          .signature-block {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
          }

          .signature-line {
            border-top: 1px solid #374151;
            width: 200px;
            text-align: center;
            padding-top: 8px;
            font-size: 10pt;
            color: #6b7280;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
          }

          th, td {
            border: 1px solid #d1d5db;
            padding: 8px 12px;
            text-align: left;
          }

          th { background: #f3f4f6; font-weight: 600; }

          .highlight { background: #fef3c7; padding: 2px 4px; border-radius: 3px; }

          @media print {
            body { padding: 20px 30px; }
          }
        </style>
      </head>
      <body>
        ${htmlContent}
      </body>
      </html>
    `

    await page.setContent(fullHtml, { waitUntil: 'networkidle0' })

    const filePath = path.join(UPLOAD_DIR, filename)

    await page.pdf({
      path: filePath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        bottom: '20mm',
        left: '15mm',
        right: '15mm'
      }
    })

    return filePath
  } finally {
    await browser.close()
  }
}
