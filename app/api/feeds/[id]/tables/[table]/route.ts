import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { id: string; table: string } }) {
  try {
    const feedId = params.id
    const tableName = params.table

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const limit = Number.parseInt(searchParams.get("limit") || "100")
    const offset = Number.parseInt(searchParams.get("offset") || "0")
    const search = searchParams.get("search") || ""

    // Map table name to Prisma model
    const modelMap: Record<string, any> = {
      agencies: prisma.agency,
      stops: prisma.stop,
      routes: prisma.route,
      trips: prisma.trip,
      stop_times: prisma.stopTime,
      calendar: prisma.calendar,
      calendar_dates: prisma.calendarDate,
      shapes: prisma.shape,
      frequencies: prisma.frequency,
      transfers: prisma.transfer,
    }

    const model = modelMap[tableName]

    if (!model) {
      return NextResponse.json({ error: "Invalid table name" }, { status: 400 })
    }

    // Build search condition based on table
    let searchCondition: any = {}

    if (search) {
      switch (tableName) {
        case "agencies":
          searchCondition = {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { agencyId: { contains: search, mode: "insensitive" } },
            ],
          }
          break
        case "stops":
          searchCondition = {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { stopId: { contains: search, mode: "insensitive" } },
            ],
          }
          break
        case "routes":
          searchCondition = {
            OR: [
              { routeId: { contains: search, mode: "insensitive" } },
              { shortName: { contains: search, mode: "insensitive" } },
              { longName: { contains: search, mode: "insensitive" } },
            ],
          }
          break
        case "trips":
          searchCondition = {
            OR: [
              { tripId: { contains: search, mode: "insensitive" } },
              { headsign: { contains: search, mode: "insensitive" } },
            ],
          }
          break
        default:
          // For other tables, don't apply search
          searchCondition = {}
      }
    }

    // Fetch data with pagination
    const data = await model.findMany({
      where: {
        feedId,
        ...searchCondition,
      },
      take: limit,
      skip: offset,
    })

    // Get total count
    const total = await model.count({
      where: {
        feedId,
        ...searchCondition,
      },
    })

    return NextResponse.json({
      data,
      total,
      limit,
      offset,
    })
  } catch (error) {
    console.error(`Error fetching ${params.table} data:`, error)
    return NextResponse.json({ error: `Failed to fetch ${params.table} data` }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string; table: string } }) {
  try {
    const feedId = params.id
    const tableName = params.table
    const data = await request.json()

    // Map table name to Prisma model
    const modelMap: Record<string, any> = {
      agencies: prisma.agency,
      stops: prisma.stop,
      routes: prisma.route,
      trips: prisma.trip,
      stop_times: prisma.stopTime,
      calendar: prisma.calendar,
      calendar_dates: prisma.calendarDate,
      shapes: prisma.shape,
      frequencies: prisma.frequency,
      transfers: prisma.transfer,
    }

    const model = modelMap[tableName]

    if (!model) {
      return NextResponse.json({ error: "Invalid table name" }, { status: 400 })
    }

    // Update record
    const result = await model.update({
      where: {
        id: data.id,
      },
      data,
    })

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error(`Error updating ${params.table} data:`, error)
    return NextResponse.json({ error: `Failed to update ${params.table} data` }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string; table: string } }) {
  try {
    const feedId = params.id
    const tableName = params.table
    const { ids } = await request.json()

    // Map table name to Prisma model
    const modelMap: Record<string, any> = {
      agencies: prisma.agency,
      stops: prisma.stop,
      routes: prisma.route,
      trips: prisma.trip,
      stop_times: prisma.stopTime,
      calendar: prisma.calendar,
      calendar_dates: prisma.calendarDate,
      shapes: prisma.shape,
      frequencies: prisma.frequency,
      transfers: prisma.transfer,
    }

    const model = modelMap[tableName]

    if (!model) {
      return NextResponse.json({ error: "Invalid table name" }, { status: 400 })
    }

    // Delete records
    await model.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(`Error deleting ${params.table} data:`, error)
    return NextResponse.json({ error: `Failed to delete ${params.table} data` }, { status: 500 })
  }
}
