import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("Checking database connection...")
  try {
    // Simple query to check connection
    const count = await prisma.gtfsFeed.count()
    console.log(`Database connection successful. Found ${count} GTFS feeds.`)
  } catch (error) {
    console.error("Database connection failed:", error)
    throw error
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
