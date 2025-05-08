"use server"

import { revalidatePath } from "next/cache"
import { parseGtfsZip, validateGtfs, storeGtfsData } from "@/lib/gtfs-parser"
import prisma from "@/lib/db"

export async function uploadGtfsFile(formData: FormData) {
  try {
    const file = formData.get("file") as File

    if (!file) {
      return { success: false, error: "No file provided" }
    }

    if (!file.name.endsWith(".zip")) {
      return { success: false, error: "File must be a ZIP archive" }
    }

    // Get file buffer
    const buffer = Buffer.from(await file.arrayBuffer())

    // Parse GTFS zip file
    const gtfsFiles = await parseGtfsZip(buffer)

    // Validate GTFS data
    const validationResult = await validateGtfs(gtfsFiles)

    // Generate feed name from file name
    const feedName = file.name.replace(".zip", "")

    // For now, use a mock user ID (in a real app, this would come from authentication)
    const userId = "mock-user-id"

    // Store validation results
    if (!validationResult.valid) {
      // Store feed with invalid status
      const feed = await prisma.gtfsFeed.create({
        data: {
          name: feedName,
          userId,
          status: "invalid",
          fileSize: buffer.length,
          validationScore: calculateValidationScore(validationResult),
          lastValidated: new Date(),
        },
      })

      // Store validation errors
      await storeValidationResults(feed.id, validationResult)

      return {
        success: false,
        feedId: feed.id,
        validationResult,
        error: "GTFS validation failed",
      }
    }

    // Store GTFS data in the database
    const feedId = await storeGtfsData(gtfsFiles, feedName, userId)

    // Update feed with validation score
    await prisma.gtfsFeed.update({
      where: { id: feedId },
      data: {
        status: "active",
        validationScore: 100,
        lastValidated: new Date(),
        fileSize: buffer.length,
      },
    })

    // Store validation warnings and notices
    await storeValidationResults(feedId, validationResult)

    revalidatePath("/")
    revalidatePath("/files")

    return {
      success: true,
      feedId,
      validationResult,
    }
  } catch (error) {
    console.error("Error uploading GTFS file:", error)
    return { success: false, error: "Failed to process GTFS file" }
  }
}

// Calculate validation score based on errors, warnings, and notices
function calculateValidationScore(validationResult: any): number {
  const errorCount = validationResult.errors.length
  const warningCount = validationResult.warnings.length
  const noticeCount = validationResult.notices.length

  if (errorCount > 0) {
    // Each error reduces score by 10%, but never below 0
    return Math.max(0, 100 - errorCount * 10)
  } else if (warningCount > 0) {
    // Each warning reduces score by 2%, but never below 70
    return Math.max(70, 100 - warningCount * 2)
  } else {
    // Each notice reduces score by 0.5%, but never below 90
    return Math.max(90, 100 - noticeCount * 0.5)
  }
}

// Store validation results in the database
async function storeValidationResults(feedId: string, validationResult: any) {
  const validationEntries = [
    ...validationResult.errors.map((error: any) => ({
      feedId,
      file: error.file,
      type: "error",
      message: error.message,
      line: error.line,
      field: error.field,
    })),
    ...validationResult.warnings.map((warning: any) => ({
      feedId,
      file: warning.file,
      type: "warning",
      message: warning.message,
      line: warning.line,
      field: warning.field,
    })),
    ...validationResult.notices.map((notice: any) => ({
      feedId,
      file: notice.file,
      type: "notice",
      message: notice.message,
      line: notice.line,
      field: notice.field,
    })),
  ]

  if (validationEntries.length > 0) {
    await prisma.validationResult.createMany({
      data: validationEntries,
    })
  }
}
