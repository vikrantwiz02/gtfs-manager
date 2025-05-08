import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const feedId = params.id

    // Fetch feed with summary counts
    const feed = await prisma.gtfsFeed.findUnique({
      where: {
        id: feedId,
      },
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
            agencies: true,
            routes: true,
            stops: true,
            trips: true,
            calendars: true,
            shapes: true,
          },
        },
      },
    })

    if (!feed) {
      return NextResponse.json({ error: "Feed not found" }, { status: 404 })
    }

    return NextResponse.json({ feed })
  } catch (error) {
    console.error("Error fetching feed:", error)
    return NextResponse.json({ error: "Failed to fetch feed" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const feedId = params.id

    // Delete feed (cascades to all related data)
    await prisma.gtfsFeed.delete({
      where: {
        id: feedId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting feed:", error)
    return NextResponse.json({ error: "Failed to delete feed" }, { status: 500 })
  }
}
