import { parse } from "csv-parse/sync"
import * as JSZip from "jszip"
import prisma from "./db"

export type GtfsValidationResult = {
  valid: boolean
  errors: GtfsValidationError[]
  warnings: GtfsValidationError[]
  notices: GtfsValidationError[]
}

export type GtfsValidationError = {
  file: string
  message: string
  type: "error" | "warning" | "notice"
  line?: number
  field?: string
}

export type GtfsFile = {
  filename: string
  content: any[]
}

// Parse a GTFS zip file
export async function parseGtfsZip(buffer: Buffer): Promise<GtfsFile[]> {
  try {
    const zip = await JSZip.loadAsync(buffer)
    const files: GtfsFile[] = []

    for (const [filename, file] of Object.entries(zip.files)) {
      // Skip directories and non-txt files
      if (file.dir || !filename.endsWith(".txt")) continue

      const content = await file.async("string")
      const records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      })

      files.push({
        filename: filename.replace(".txt", ""),
        content: records,
      })
    }

    return files
  } catch (error) {
    console.error("Error parsing GTFS zip:", error)
    throw new Error("Failed to parse GTFS zip file")
  }
}

// Validate GTFS data against the specification
export async function validateGtfs(files: GtfsFile[]): Promise<GtfsValidationResult> {
  const result: GtfsValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    notices: [],
  }

  // Check for required files
  const requiredFiles = ["agency", "stops", "routes", "trips", "stop_times"]
  const fileNames = files.map((f) => f.filename)

  for (const requiredFile of requiredFiles) {
    if (!fileNames.includes(requiredFile)) {
      result.errors.push({
        file: requiredFile,
        message: `Required file ${requiredFile}.txt is missing`,
        type: "error",
      })
      result.valid = false
    }
  }

  // Validate each file
  for (const file of files) {
    const fileValidation = await validateGtfsFile(file, files)
    result.errors.push(...fileValidation.errors)
    result.warnings.push(...fileValidation.warnings)
    result.notices.push(...fileValidation.notices)

    if (fileValidation.errors.length > 0) {
      result.valid = false
    }
  }

  return result
}

// Validate a single GTFS file
async function validateGtfsFile(file: GtfsFile, allFiles: GtfsFile[]): Promise<GtfsValidationResult> {
  const result: GtfsValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    notices: [],
  }

  // Check for empty file
  if (file.content.length === 0) {
    result.warnings.push({
      file: file.filename,
      message: `File ${file.filename}.txt is empty`,
      type: "warning",
    })
  }

  // Validate based on file type
  switch (file.filename) {
    case "agency":
      validateAgencyFile(file, result)
      break
    case "stops":
      validateStopsFile(file, result)
      break
    case "routes":
      validateRoutesFile(file, result, allFiles)
      break
    case "trips":
      validateTripsFile(file, result, allFiles)
      break
    case "stop_times":
      validateStopTimesFile(file, result, allFiles)
      break
    // Add more file validations as needed
  }

  return result
}

// Validate agency.txt
function validateAgencyFile(file: GtfsFile, result: GtfsValidationResult) {
  const requiredFields = ["agency_name", "agency_url", "agency_timezone"]

  // Check for required fields
  for (const record of file.content) {
    for (const field of requiredFields) {
      if (!record[field] || record[field].trim() === "") {
        result.errors.push({
          file: file.filename,
          message: `Missing required field: ${field}`,
          type: "error",
          field,
        })
        result.valid = false
      }
    }
  }

  // Check for duplicate agency_id
  const agencyIds = file.content.filter((record) => record.agency_id).map((record) => record.agency_id)

  const duplicateIds = findDuplicates(agencyIds)
  for (const id of duplicateIds) {
    result.errors.push({
      file: file.filename,
      message: `Duplicate agency_id: ${id}`,
      type: "error",
      field: "agency_id",
    })
    result.valid = false
  }
}

// Validate stops.txt
function validateStopsFile(file: GtfsFile, result: GtfsValidationResult) {
  const requiredFields = ["stop_id", "stop_name", "stop_lat", "stop_lon"]

  // Check for required fields
  for (const [index, record] of file.content.entries()) {
    for (const field of requiredFields) {
      if (!record[field] || record[field].trim() === "") {
        result.errors.push({
          file: file.filename,
          message: `Missing required field: ${field}`,
          type: "error",
          line: index + 2, // +2 for header row and 0-indexing
          field,
        })
        result.valid = false
      }
    }

    // Validate lat/lon values
    if (record.stop_lat && record.stop_lon) {
      const lat = Number.parseFloat(record.stop_lat)
      const lon = Number.parseFloat(record.stop_lon)

      if (isNaN(lat) || lat < -90 || lat > 90) {
        result.errors.push({
          file: file.filename,
          message: `Invalid stop_lat value: ${record.stop_lat}. Must be between -90 and 90.`,
          type: "error",
          line: index + 2,
          field: "stop_lat",
        })
        result.valid = false
      }

      if (isNaN(lon) || lon < -180 || lon > 180) {
        result.errors.push({
          file: file.filename,
          message: `Invalid stop_lon value: ${record.stop_lon}. Must be between -180 and 180.`,
          type: "error",
          line: index + 2,
          field: "stop_lon",
        })
        result.valid = false
      }

      // Check for (0,0) coordinates
      if (lat === 0 && lon === 0) {
        result.warnings.push({
          file: file.filename,
          message: `Stop ${record.stop_id} has coordinates (0,0), which is likely invalid`,
          type: "warning",
          line: index + 2,
        })
      }
    }
  }

  // Check for duplicate stop_id
  const stopIds = file.content.map((record) => record.stop_id)
  const duplicateIds = findDuplicates(stopIds)

  for (const id of duplicateIds) {
    result.errors.push({
      file: file.filename,
      message: `Duplicate stop_id: ${id}`,
      type: "error",
      field: "stop_id",
    })
    result.valid = false
  }
}

// Validate routes.txt
function validateRoutesFile(file: GtfsFile, result: GtfsValidationResult, allFiles: GtfsFile[]) {
  const requiredFields = ["route_id", "route_type"]

  // Check for required fields
  for (const [index, record] of file.content.entries()) {
    for (const field of requiredFields) {
      if (!record[field] || record[field].trim() === "") {
        result.errors.push({
          file: file.filename,
          message: `Missing required field: ${field}`,
          type: "error",
          line: index + 2,
          field,
        })
        result.valid = false
      }
    }

    // Validate route_type
    if (record.route_type) {
      const routeType = Number.parseInt(record.route_type)
      const validRouteTypes = [0, 1, 2, 3, 4, 5, 6, 7, 11, 12]

      if (isNaN(routeType) || !validRouteTypes.includes(routeType)) {
        result.errors.push({
          file: file.filename,
          message: `Invalid route_type value: ${record.route_type}`,
          type: "error",
          line: index + 2,
          field: "route_type",
        })
        result.valid = false
      }
    }

    // Check agency_id references
    if (record.agency_id) {
      const agencyFile = allFiles.find((f) => f.filename === "agency")
      if (agencyFile) {
        const agencyExists = agencyFile.content.some((a) => a.agency_id === record.agency_id)
        if (!agencyExists) {
          result.errors.push({
            file: file.filename,
            message: `Route ${record.route_id} references non-existent agency_id: ${record.agency_id}`,
            type: "error",
            line: index + 2,
            field: "agency_id",
          })
          result.valid = false
        }
      }
    }
  }

  // Check for duplicate route_id
  const routeIds = file.content.map((record) => record.route_id)
  const duplicateIds = findDuplicates(routeIds)

  for (const id of duplicateIds) {
    result.errors.push({
      file: file.filename,
      message: `Duplicate route_id: ${id}`,
      type: "error",
      field: "route_id",
    })
    result.valid = false
  }
}

// Validate trips.txt
function validateTripsFile(file: GtfsFile, result: GtfsValidationResult, allFiles: GtfsFile[]) {
  const requiredFields = ["route_id", "service_id", "trip_id"]

  // Check for required fields
  for (const [index, record] of file.content.entries()) {
    for (const field of requiredFields) {
      if (!record[field] || record[field].trim() === "") {
        result.errors.push({
          file: file.filename,
          message: `Missing required field: ${field}`,
          type: "error",
          line: index + 2,
          field,
        })
        result.valid = false
      }
    }

    // Check route_id references
    if (record.route_id) {
      const routesFile = allFiles.find((f) => f.filename === "routes")
      if (routesFile) {
        const routeExists = routesFile.content.some((r) => r.route_id === record.route_id)
        if (!routeExists) {
          result.errors.push({
            file: file.filename,
            message: `Trip ${record.trip_id} references non-existent route_id: ${record.route_id}`,
            type: "error",
            line: index + 2,
            field: "route_id",
          })
          result.valid = false
        }
      }
    }

    // Check service_id references
    if (record.service_id) {
      const calendarFile = allFiles.find((f) => f.filename === "calendar")
      const calendarDatesFile = allFiles.find((f) => f.filename === "calendar_dates")

      let serviceExists = false

      if (calendarFile) {
        serviceExists = calendarFile.content.some((c) => c.service_id === record.service_id)
      }

      if (!serviceExists && calendarDatesFile) {
        serviceExists = calendarDatesFile.content.some((c) => c.service_id === record.service_id)
      }

      if (!serviceExists) {
        result.warnings.push({
          file: file.filename,
          message: `Trip ${record.trip_id} references service_id: ${record.service_id} which is not defined in calendar.txt or calendar_dates.txt`,
          type: "warning",
          line: index + 2,
          field: "service_id",
        })
      }
    }
  }

  // Check for duplicate trip_id
  const tripIds = file.content.map((record) => record.trip_id)
  const duplicateIds = findDuplicates(tripIds)

  for (const id of duplicateIds) {
    result.errors.push({
      file: file.filename,
      message: `Duplicate trip_id: ${id}`,
      type: "error",
      field: "trip_id",
    })
    result.valid = false
  }
}

// Validate stop_times.txt
function validateStopTimesFile(file: GtfsFile, result: GtfsValidationResult, allFiles: GtfsFile[]) {
  const requiredFields = ["trip_id", "stop_id", "stop_sequence"]

  // Check for required fields
  for (const [index, record] of file.content.entries()) {
    for (const field of requiredFields) {
      if (!record[field] || record[field].trim() === "") {
        result.errors.push({
          file: file.filename,
          message: `Missing required field: ${field}`,
          type: "error",
          line: index + 2,
          field,
        })
        result.valid = false
      }
    }

    // Validate time format
    for (const timeField of ["arrival_time", "departure_time"]) {
      if (record[timeField] && !isValidTime(record[timeField])) {
        result.errors.push({
          file: file.filename,
          message: `Invalid ${timeField} format: ${record[timeField]}. Expected format: HH:MM:SS`,
          type: "error",
          line: index + 2,
          field: timeField,
        })
        result.valid = false
      }
    }

    // Check trip_id references
    if (record.trip_id) {
      const tripsFile = allFiles.find((f) => f.filename === "trips")
      if (tripsFile) {
        const tripExists = tripsFile.content.some((t) => t.trip_id === record.trip_id)
        if (!tripExists) {
          result.errors.push({
            file: file.filename,
            message: `Stop time references non-existent trip_id: ${record.trip_id}`,
            type: "error",
            line: index + 2,
            field: "trip_id",
          })
          result.valid = false
        }
      }
    }

    // Check stop_id references
    if (record.stop_id) {
      const stopsFile = allFiles.find((f) => f.filename === "stops")
      if (stopsFile) {
        const stopExists = stopsFile.content.some((s) => s.stop_id === record.stop_id)
        if (!stopExists) {
          result.errors.push({
            file: file.filename,
            message: `Stop time references non-existent stop_id: ${record.stop_id}`,
            type: "error",
            line: index + 2,
            field: "stop_id",
          })
          result.valid = false
        }
      }
    }
  }

  // Check for increasing stop_sequence within trips
  const tripStopTimes = new Map<string, any[]>()

  for (const record of file.content) {
    if (!tripStopTimes.has(record.trip_id)) {
      tripStopTimes.set(record.trip_id, [])
    }
    tripStopTimes.get(record.trip_id)?.push(record)
  }

  for (const [tripId, stopTimes] of tripStopTimes.entries()) {
    // Sort by stop_sequence
    stopTimes.sort((a, b) => Number.parseInt(a.stop_sequence) - Number.parseInt(b.stop_sequence))

    // Check for arrival/departure time sequence
    let prevDepartureTime = null
    for (const [index, stopTime] of stopTimes.entries()) {
      if (stopTime.arrival_time && stopTime.departure_time) {
        const arrivalTime = parseTime(stopTime.arrival_time)
        const departureTime = parseTime(stopTime.departure_time)

        if (arrivalTime > departureTime) {
          result.errors.push({
            file: file.filename,
            message: `Trip ${tripId}: Arrival time (${stopTime.arrival_time}) is later than departure time (${stopTime.departure_time})`,
            type: "error",
            field: "arrival_time",
          })
          result.valid = false
        }

        if (prevDepartureTime !== null && arrivalTime < prevDepartureTime) {
          result.warnings.push({
            file: file.filename,
            message: `Trip ${tripId}: Arrival time (${stopTime.arrival_time}) is earlier than previous stop's departure time`,
            type: "warning",
            field: "arrival_time",
          })
        }

        prevDepartureTime = departureTime
      }
    }
  }
}

// Helper function to find duplicates in an array
function findDuplicates(array: any[]): any[] {
  return array.filter((item, index) => array.indexOf(item) !== index)
}

// Helper function to validate time format (HH:MM:SS)
function isValidTime(time: string): boolean {
  const timeRegex = /^([0-9]{1,2}):([0-5][0-9]):([0-5][0-9])$/
  return timeRegex.test(time)
}

// Helper function to parse time string to seconds
function parseTime(time: string): number {
  const [hours, minutes, seconds] = time.split(":").map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

// Store GTFS data in the database
export async function storeGtfsData(files: GtfsFile[], feedName: string, userId: string): Promise<string> {
  try {
    // Create a new feed record
    const feed = await prisma.gtfsFeed.create({
      data: {
        name: feedName,
        userId,
        uploadDate: new Date(),
        status: "active",
      },
    })

    // Process each file and store its data
    for (const file of files) {
      switch (file.filename) {
        case "agency":
          await storeAgencyData(file.content, feed.id)
          break
        case "stops":
          await storeStopsData(file.content, feed.id)
          break
        case "routes":
          await storeRoutesData(file.content, feed.id)
          break
        case "trips":
          await storeTripsData(file.content, feed.id)
          break
        case "stop_times":
          await storeStopTimesData(file.content, feed.id)
          break
        case "calendar":
          await storeCalendarData(file.content, feed.id)
          break
        // Add more cases for other GTFS files
      }
    }

    return feed.id
  } catch (error) {
    console.error("Error storing GTFS data:", error)
    throw new Error("Failed to store GTFS data in the database")
  }
}

// Store agency data
async function storeAgencyData(data: any[], feedId: string) {
  const agencies = data.map((agency) => ({
    feedId,
    agencyId: agency.agency_id || "default",
    name: agency.agency_name,
    url: agency.agency_url,
    timezone: agency.agency_timezone,
    lang: agency.agency_lang,
    phone: agency.agency_phone,
    fareUrl: agency.agency_fare_url,
    email: agency.agency_email,
  }))

  await prisma.agency.createMany({
    data: agencies,
    skipDuplicates: true,
  })
}

// Store stops data
async function storeStopsData(data: any[], feedId: string) {
  const stops = data.map((stop) => ({
    feedId,
    stopId: stop.stop_id,
    name: stop.stop_name,
    lat: Number.parseFloat(stop.stop_lat),
    lon: Number.parseFloat(stop.stop_lon),
    code: stop.stop_code,
    description: stop.stop_desc,
    zoneId: stop.zone_id,
    url: stop.stop_url,
    locationType: Number.parseInt(stop.location_type || "0"),
    parentStation: stop.parent_station,
    timezone: stop.stop_timezone,
    wheelchairBoarding: Number.parseInt(stop.wheelchair_boarding || "0"),
    levelId: stop.level_id,
    platformCode: stop.platform_code,
  }))

  await prisma.stop.createMany({
    data: stops,
    skipDuplicates: true,
  })
}

// Store routes data
async function storeRoutesData(data: any[], feedId: string) {
  const routes = data.map((route) => ({
    feedId,
    routeId: route.route_id,
    agencyId: route.agency_id,
    shortName: route.route_short_name,
    longName: route.route_long_name,
    description: route.route_desc,
    type: Number.parseInt(route.route_type),
    url: route.route_url,
    color: route.route_color,
    textColor: route.route_text_color,
    sortOrder: route.route_sort_order ? Number.parseInt(route.route_sort_order) : null,
  }))

  await prisma.route.createMany({
    data: routes,
    skipDuplicates: true,
  })
}

// Store trips data
async function storeTripsData(data: any[], feedId: string) {
  const trips = data.map((trip) => ({
    feedId,
    tripId: trip.trip_id,
    routeId: trip.route_id,
    serviceId: trip.service_id,
    headsign: trip.trip_headsign,
    shortName: trip.trip_short_name,
    directionId: trip.direction_id ? Number.parseInt(trip.direction_id) : null,
    blockId: trip.block_id,
    shapeId: trip.shape_id,
    wheelchairAccessible: trip.wheelchair_accessible ? Number.parseInt(trip.wheelchair_accessible) : null,
    bikesAllowed: trip.bikes_allowed ? Number.parseInt(trip.bikes_allowed) : null,
  }))

  await prisma.trip.createMany({
    data: trips,
    skipDuplicates: true,
  })
}

// Store stop times data
async function storeStopTimesData(data: any[], feedId: string) {
  const stopTimes = data.map((stopTime) => ({
    feedId,
    tripId: stopTime.trip_id,
    arrivalTime: stopTime.arrival_time,
    departureTime: stopTime.departure_time,
    stopId: stopTime.stop_id,
    stopSequence: Number.parseInt(stopTime.stop_sequence),
    stopHeadsign: stopTime.stop_headsign,
    pickupType: stopTime.pickup_type ? Number.parseInt(stopTime.pickup_type) : 0,
    dropOffType: stopTime.drop_off_type ? Number.parseInt(stopTime.drop_off_type) : 0,
    shapeDistTraveled: stopTime.shape_dist_traveled ? Number.parseFloat(stopTime.shape_dist_traveled) : null,
    timepoint: stopTime.timepoint ? Number.parseInt(stopTime.timepoint) : 1,
  }))

  // Process in batches to avoid memory issues
  const batchSize = 1000
  for (let i = 0; i < stopTimes.length; i += batchSize) {
    const batch = stopTimes.slice(i, i + batchSize)
    await prisma.stopTime.createMany({
      data: batch,
      skipDuplicates: true,
    })
  }
}

// Store calendar data
async function storeCalendarData(data: any[], feedId: string) {
  const calendar = data.map((cal) => ({
    feedId,
    serviceId: cal.service_id,
    monday: cal.monday === "1",
    tuesday: cal.tuesday === "1",
    wednesday: cal.wednesday === "1",
    thursday: cal.thursday === "1",
    friday: cal.friday === "1",
    saturday: cal.saturday === "1",
    sunday: cal.sunday === "1",
    startDate: parseGtfsDate(cal.start_date),
    endDate: parseGtfsDate(cal.end_date),
  }))

  await prisma.calendar.createMany({
    data: calendar,
    skipDuplicates: true,
  })
}

// Helper function to parse GTFS date format (YYYYMMDD)
function parseGtfsDate(dateStr: string): Date {
  const year = Number.parseInt(dateStr.substring(0, 4))
  const month = Number.parseInt(dateStr.substring(4, 6)) - 1 // JS months are 0-indexed
  const day = Number.parseInt(dateStr.substring(6, 8))
  return new Date(year, month, day)
}
