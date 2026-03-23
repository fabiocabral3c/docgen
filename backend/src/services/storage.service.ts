import fs from 'fs'
import path from 'path'

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'

export function ensureUploadDir(): void {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  }
}

export function getFilePath(filename: string): string {
  return path.join(UPLOAD_DIR, filename)
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath)
}

export function deleteFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath)
  }
}

export function getPublicUrl(filename: string): string {
  const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3001}`
  return `${baseUrl}/uploads/${filename}`
}
