import { getApps, initializeApp, applicationDefault } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

const email = "cuttinganddrillingexperts@gmail.com"

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("GOOGLE_APPLICATION_CREDENTIALS is not set.")
  console.error("Set it to a local service-account JSON path for this Firebase project only.")
  process.exit(1)
}

const app = getApps()[0] ?? initializeApp({ credential: applicationDefault() })
const auth = getAuth(app)
const user = await auth.getUserByEmail(email)
await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true })
const updatedUser = await auth.getUser(user.uid)

console.log(`Custom Claim set for ${updatedUser.email}: admin=${updatedUser.customClaims?.admin === true}`)