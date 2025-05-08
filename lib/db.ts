import { PrismaClient } from "@prisma/client"

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit.
const globalForPrisma = global as unknown as { prisma: PrismaClient }

// Check if DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.warn(
    "WARNING: DATABASE_URL environment variable is not set. Using a fallback for development. This will not work in production.",
  )

  // Set a fallback for development only
  if (process.env.NODE_ENV !== "production") {
    process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/gtfs_manager?schema=public"
  }
}

// Create a new PrismaClient instance with logging enabled
const createPrismaClient = () => {
  console.log(
    "Initializing Prisma Client with DATABASE_URL:",
    process.env.DATABASE_URL ? `${process.env.DATABASE_URL.substring(0, 15)}...` : "Not set",
  )

  const client = new PrismaClient({
    log: ["query", "info", "warn", "error"],
  })

  // Test the connection
  client
    .$connect()
    .then(() => {
      console.log("Database connection established successfully")
    })
    .catch((e) => {
      console.error("Failed to connect to database:", e)
    })

  return client
}

// Use existing PrismaClient if it exists, otherwise create a new one
export const prisma = globalForPrisma.prisma || createPrismaClient()

// In development, attach PrismaClient to the global object to prevent multiple instances
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}

export default prisma
