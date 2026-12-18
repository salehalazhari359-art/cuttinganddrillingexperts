import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import nextEnv from "@next/env"
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

nextEnv.loadEnvConfig(process.cwd())

const email = "cuttinganddrillingexperts@gmail.com"
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n")

if (Boolean(clientEmail) !== Boolean(privateKey)) {
  throw new Error("Set both FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY, or configure Application Default Credentials.")
}

const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
const defaultCredentialsPath = join(
  process.env.APPDATA || homedir(),
  "gcloud",
  "application_default_credentials.json",
)

if (clientEmail && privateKey && !projectId) {
  throw new Error("Set FIREBASE_PROJECT_ID to the existing Firebase project before checking admin claims.")
}

if (credentialsPath && !existsSync(credentialsPath)) {
  throw new Error("GOOGLE_APPLICATION_CREDENTIALS points to a file that does not exist.")
}

if (!clientEmail && !credentialsPath && !existsSync(defaultCredentialsPath)
  && !process.env.K_SERVICE && !process.env.GCLOUD_PROJECT && !process.env.GOOGLE_CLOUD_PROJECT) {
  throw new Error("Firebase Admin credentials are missing. Configure a service account or Application Default Credentials for the existing project.")
}

const credential = clientEmail && privateKey
  ? cert({ projectId, clientEmail, privateKey })
  : applicationDefault()

const app = getApps()[0] ?? initializeApp({
  credential,
  ...(projectId ? { projectId } : {}),
})
const user = await getAuth(app).getUserByEmail(email)

console.log(`admin_claim=${user.customClaims?.admin === true}`)
