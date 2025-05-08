import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    console.log("API: /api/feeds GET request received")
    console.log("DATABASE_URL exists:", !!process.env.DATABASE_URL)

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const offset = Number.parseInt(searchParams.get("offset") || "0")
    const search = searchParams.get("search") || ""

    console.log("API: Query params:", { limit, offset, search })

    // Test database connection first
    try {
      await prisma.$queryRaw`SELECT 1`
      console.log("API: Database connection test successful")
    } catch (dbError) {
      console.error("API: Database connection test failed:", dbError)

      // Return sample data for development
      if (process.env.NODE_ENV !== "production") {
        console.log("API: Returning sample data for development")
        return NextResponse.json({
          feeds: [
            {
              id: "sample-1",
              name: "Sample GTFS Data",
              uploadDate: new Date().toISOString(),
              status: "active",
              _count: { routes: 5, stops: 10, trips: 20 },
              user: { name: "Demo User", image: null },
            },
          ],
          total: 1,
          limit,
          offset,
        })
      }

      return NextResponse.json(
        { error: "Database connection failed", details: dbError instanceof Error ? dbError.message : String(dbError) },
        { status: 500 },
      )
    }

    // Fetch feeds with search and pagination
    console.log("API: Fetching feeds from database")
    const feeds = await prisma.gtfsFeed.findMany({
      where: {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      orderBy: {
        uploadDate: "desc",
      },
      take: limit,
      skip: offset,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            routes: true,
            stops: true,
            trips: true,
          },
        },
      },
    })

    console.log(`API: Found ${feeds.length} feeds`)

    // Get total count for pagination
    const total = await prisma.gtfsFeed.count({
      where: {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
    })

    console.log(`API: Total feeds count: ${total}`)

    return NextResponse.json({
      feeds,
      total,
      limit,
      offset,
    })
  } catch (error) {
    console.error("API: Error fetching feeds:", error)

    // Return sample data for development
    if (process.env.NODE_ENV !== "production") {
      console.log("API: Returning sample data for development due to error")
      return NextResponse.json({
        feeds: [
          {
            id: "sample-1",
            name: "Sample GTFS Data",
            uploadDate: new Date().toISOString(),
            status: "active",
            _count: { routes: 5, stops: 10, trips: 20 },
            user: { name: "Demo User", image: null },
          },
        ],
        total: 1,
        limit: 10,
        offset: 0,
      })
    }

    return NextResponse.json(
      { error: "Failed to fetch feeds", details: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}
