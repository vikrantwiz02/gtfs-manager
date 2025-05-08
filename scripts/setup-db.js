// Script to set up the database
// Run with: node scripts/setup-db.js

require("dotenv").config()
const { execSync } = require("child_process")
const { PrismaClient } = require("@prisma/client")

console.log("Checking DATABASE_URL environment variable...")
if (!process.env.DATABASE_URL) {
  console.error("ERROR: DATABASE_URL environment variable is not set.")
  console.log("Please create a .env file with DATABASE_URL or set it in your environment.")
  process.exit(1)
}

console.log("DATABASE_URL is set. Setting up the database...")

// Function to run a command and log its output
function runCommand(command) {
  console.log(`Running: ${command}`)
  try {
    const output = execSync(command, { stdio: "inherit" })
    return output
  } catch (error) {
    console.error(`Command failed: ${command}`)
    console.error(error.message)
    return null
  }
}

// Main function
async function main() {
  try {
    // Generate Prisma client
    runCommand("npx prisma generate")

    // Create a demo user for testing
    const prisma = new PrismaClient()

    try {
      // Check if the User table exists
      await prisma.$queryRaw`SELECT 1 FROM "User" LIMIT 1`
      console.log("Database tables already exist. Skipping migration.")
    } catch (error) {
      // If the table doesn't exist, run the migration
      console.log("Database tables don't exist. Running migration...")
      runCommand("npx prisma migrate dev --name init")

      // Create a demo user
      console.log("Creating demo user...")
      await prisma.user.create({
        data: {
          id: "demo-user-id",
          name: "Demo User",
          email: "demo@example.com",
        },
      })

      console.log("Demo user created successfully!")
    }

    // Create a sample GTFS feed
    try {
      const feedCount = await prisma.gtfsFeed.count()
      if (feedCount === 0) {
        console.log("Creating sample GTFS feed...")
        await prisma.gtfsFeed.create({
          data: {
            id: "sample-feed-id",
            name: "Sample GTFS Feed",
            description: "A sample GTFS feed for testing",
            userId: "demo-user-id",
            status: "active",
            validationScore: 95,
            fileSize: 1024 * 1024, // 1MB
          },
        })
        console.log("Sample GTFS feed created successfully!")
      } else {
        console.log(`Found ${feedCount} existing GTFS feeds. Skipping sample data creation.`)
      }
    } catch (error) {
      console.error("Error creating sample data:", error)
    }

    console.log("Database setup completed successfully!")
  } catch (error) {
    console.error("Database setup failed:", error)
    process.exit(1)
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
