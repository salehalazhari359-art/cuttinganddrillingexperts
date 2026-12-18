import "server-only"

import { existsSync, statSync } from "node:fs"
import { applicationDefault, getApps, initializeApp, cert } from "firebase-admin/app"
import { initializeFirestore } from "firebase-admin/firestore"

let adminDb: ReturnType<typeof initializeFirestore> | undefined

export function hasFirebaseAdminConfig() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const hasServiceAccount = Boolean(
    projectId && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY,
  )
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  const hasCredentialsFile = Boolean(
    credentialsPath
      && existsSync(credentialsPath)
      && statSync(credentialsPath).isFile(),
  )
  const hasApplicationDefaultCredentials = Boolean(
    hasCredentialsFile
      || process.env.K_SERVICE
      || process.env.GCLOUD_PROJECT
      || process.env.GOOGLE_CLOUD_PROJECT,
  )

  return hasServiceAccount || hasApplicationDefaultCredentials
}

export function getAdminApp() {
  const existingApp = getApps()[0]
  if (existingApp) return existingApp

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")

  if (!hasFirebaseAdminConfig()) {
    throw new Error("Firebase Admin credentials are not configured")
  }

  const credential = clientEmail && privateKey
    ? cert({ projectId, clientEmail, privateKey })
    : applicationDefault()

  return initializeApp({
    credential,
    ...(projectId ? { projectId } : {}),
  })
}

export function getAdminDb() {
  if (!adminDb) {
    adminDb = initializeFirestore(getAdminApp(), { preferRest: true })
  }

  return adminDb
}
