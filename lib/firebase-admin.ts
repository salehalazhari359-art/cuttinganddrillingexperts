import { getApps, initializeApp, type FirebaseApp } from "firebase/app"
import {
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type DocumentData,
  type Firestore,
  type QueryConstraint,
} from "firebase/firestore"

import { db as browserDb } from "@/lib/firebase"

export type AdminDocumentSnapshot = {
  id: string
  exists: boolean
  data: () => DocumentData
  get: (field: string) => unknown
}

type QuerySnapshot = {
  docs: AdminDocumentSnapshot[]
  size: number
}

class AdminDocumentReference {
  constructor(private readonly db: Firestore, private readonly name: string, private readonly id: string) {}

  async get(): Promise<AdminDocumentSnapshot> {
    const snapshot = await getDoc(doc(this.db, this.name, this.id))
    return toDocumentSnapshot(snapshot)
  }
}

class AdminQuery {
  private constraints: QueryConstraint[] = []

  constructor(private readonly db: Firestore, private readonly name: string) {}

  select(..._fields: string[]) {
    return this
  }

  where(field: string, operator: "<" | "<=" | "==" | "!=" | ">=" | ">" | "array-contains" | "in" | "array-contains-any" | "not-in", value: unknown) {
    this.constraints.push(where(field, operator, value))
    return this
  }

  orderBy(field: string, _direction?: "asc" | "desc") {
    this.constraints.push(orderBy(field === "__name__" || field === FieldPath.documentId() ? documentId() : field))
    return this
  }

  limit(value: number) {
    this.constraints.push(limit(value))
    return this
  }

  startAfter(..._values: unknown[]) {
    return this
  }

  doc(id: string) {
    return new AdminDocumentReference(this.db, this.name, id)
  }

  count() {
    return {
      get: async () => {
        const snapshot = await getCountFromServer(query(collection(this.db, this.name), ...this.constraints))
        return { data: () => ({ count: snapshot.data().count }) }
      },
    }
  }

  async get(): Promise<QuerySnapshot> {
    const snapshot = await getDocs(query(collection(this.db, this.name), ...this.constraints))
    return {
      docs: snapshot.docs.map(toDocumentSnapshot),
      size: snapshot.size,
    }
  }
}

class AdminDb {
  constructor(private readonly db: Firestore) {}

  collection(name: string) {
    return new AdminQuery(this.db, name)
  }
}

function toDocumentSnapshot(snapshot: { id: string; exists: () => boolean; data: () => DocumentData | undefined; get: (field: string) => unknown }): AdminDocumentSnapshot {
  return {
    id: snapshot.id,
    exists: snapshot.exists(),
    data: () => snapshot.data() ?? {},
    get: (field: string) => snapshot.get(field),
  }
}

export const FieldPath = {
  documentId: () => "__name__",
}

export class Timestamp {
  constructor(public readonly seconds: number, public readonly nanoseconds = 0) {}

  toDate() {
    return new Date(this.seconds * 1000 + Math.floor(this.nanoseconds / 1_000_000))
  }
}

export function hasFirebaseAdminConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY
    && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  )
}

export function getAdminApp(): FirebaseApp {
  return getApps()[0] ?? initializeApp({
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  })
}

export function getAdminDb() {
  return new AdminDb(browserDb)
}

export async function verifyAdminIdToken(token: string) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  if (!apiKey) throw new Error("Firebase web configuration is unavailable")

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token }),
      cache: "no-store",
    },
  )
  if (!response.ok) throw new Error("Invalid authentication token")

  const result = await response.json() as {
    users?: Array<{ localId?: string; customAttributes?: string }>
  }
  const user = result.users?.[0]
  if (!user) throw new Error("Invalid authentication token")

  let customAttributes: Record<string, unknown> = {}
  if (user.customAttributes) {
    try {
      customAttributes = JSON.parse(user.customAttributes) as Record<string, unknown>
    } catch {
      customAttributes = {}
    }
  }
  return {
    uid: user.localId,
    admin: customAttributes.admin === true,
  }
}
