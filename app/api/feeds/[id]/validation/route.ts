import { type NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const feedId = params.id

    // Fetch validation results
    const validationResults = await prisma.validationResult.findMany({
      where: {
        feedId,
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    // Group by file and type
    const groupedResults = validationResults.reduce((acc: any, result) => {
      if (!acc[result.file]) {
        acc[result.file] = {
          name: result.file,
          status: result.type === "error" ? "error" : result.type === "warning" ? "warning" : "success",
          items: [],
        }
      }

      // Update status based on severity
      if (result.type === "error" && acc[result.file].status !== "error") {
        acc[result.file].status = "error"
      } else if (result.type === "warning" && acc[result.file].status !== "error") {
        acc[result.file].status = "warning"
      }

      acc[result.file].items.push({
        type: result.type,
        message: result.message,
        line: result.line,
        field: result.field,
      })

      return acc
    }, {})

    // Convert to array
    const categories = Object.values(groupedResults)

    // Count by type
    const errors = validationResults.filter((r) => r.type === "error").length
    const warnings = validationResults.filter((r) => r.type === "warning").length
    const notices = validationResults.filter((r) => r.type === "notice").length

    // Get validation score
    const feed = await prisma.gtfsFeed.findUnique({
      where: {
        id: feedId,
      },
      select: {
        validationScore: true,
      },
    })

    return NextResponse.json({
      score: feed?.validationScore || 0,
      errors,
      warnings,
      notices,
      categories,
    })
  } catch (error) {
    console.error("Error fetching validation results:", error)
    return NextResponse.json({ error: "Failed to fetch validation results" }, { status: 500 })
  }
}
