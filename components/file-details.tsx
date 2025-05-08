"use client"

import { useState, useEffect } from "react"
import { FileText, Calendar, User, CheckCircle, AlertTriangle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

export function FileDetails({ id }: { id: string }) {
  const [fileDetails, setFileDetails] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchFileDetails = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/feeds/${id}`)

        if (!response.ok) {
          throw new Error("Failed to fetch file details")
        }

        const data = await response.json()
        setFileDetails(data.feed)
        setLoading(false)
      } catch (err) {
        console.error("Error fetching file details:", err)
        setError("Failed to load file details")
        setLoading(false)
      }
    }

    fetchFileDetails()
  }, [id])

  if (loading) {
    return <FileDetailsLoading />
  }

  if (error || !fileDetails) {
    return (
      <div className="bg-red-50 dark:bg-red-950/30 p-6 rounded-xl border border-red-200 dark:border-red-800 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500 dark:text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error Loading File Details</h3>
        <p className="text-red-600 dark:text-red-400">{error || "File not found"}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
              <FileText className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{fileDetails.name}</h2>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400 mt-1">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  <span>{new Date(fileDetails.uploadDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <User className="h-4 w-4" />
                  <span>{fileDetails.user?.name || "Unknown User"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText className="h-4 w-4" />
                  <span>{formatFileSize(fileDetails.fileSize)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {fileDetails.status === "active" ? (
              <Badge className="px-3 py-1.5 bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-800">
                <CheckCircle className="h-4 w-4 mr-1.5" /> Valid GTFS
              </Badge>
            ) : (
              <Badge className="px-3 py-1.5 bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-800">
                <AlertTriangle className="h-4 w-4 mr-1.5" /> Invalid GTFS
              </Badge>
            )}

            <div className="text-sm bg-slate-100 dark:bg-slate-700 px-3 py-1.5 rounded-full">
              <span className="text-slate-500 dark:text-slate-400">Validation Score: </span>
              <span
                className={
                  (fileDetails.validationScore || 0) >= 90
                    ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                    : (fileDetails.validationScore || 0) >= 70
                      ? "text-amber-600 dark:text-amber-400 font-semibold"
                      : "text-red-600 dark:text-red-400 font-semibold"
                }
              >
                {fileDetails.validationScore || 0}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { key: "agencies", label: "Agencies" },
          { key: "routes", label: "Routes" },
          { key: "stops", label: "Stops" },
          { key: "trips", label: "Trips" },
          { key: "calendars", label: "Calendar" },
          { key: "shapes", label: "Shapes" },
        ].map(({ key, label }) => (
          <Card
            key={key}
            className="border-slate-200 dark:border-slate-700 hover:shadow-md transition-all overflow-hidden"
          >
            <CardContent className="p-0">
              <div className="flex flex-col h-full">
                <div className="bg-slate-50 dark:bg-slate-800 p-3 border-b border-slate-200 dark:border-slate-700">
                  <div className="capitalize text-slate-500 dark:text-slate-400 text-sm font-medium">{label}</div>
                </div>
                <div className="p-4 flex items-center justify-center flex-1">
                  <div className="text-3xl font-bold text-slate-900 dark:text-slate-50">
                    {fileDetails._count?.[key] || 0}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function FileDetailsLoading() {
  return (
    <div className="grid gap-6">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Skeleton className="w-14 h-14 rounded-xl" />
            <div>
              <Skeleton className="h-8 w-64 mb-2" />
              <div className="flex flex-wrap items-center gap-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-32" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-8 w-32 rounded-full" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array(6)
          .fill(0)
          .map((_, i) => (
            <Card key={i} className="border-slate-200 dark:border-slate-700 overflow-hidden">
              <CardContent className="p-0">
                <div className="flex flex-col h-full">
                  <div className="bg-slate-50 dark:bg-slate-800 p-3 border-b border-slate-200 dark:border-slate-700">
                    <Skeleton className="h-5 w-20" />
                  </div>
                  <div className="p-4 flex items-center justify-center flex-1">
                    <Skeleton className="h-10 w-16" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  )
}

// Helper function to format file size
function formatFileSize(bytes?: number): string {
  if (!bytes) return "Unknown size"

  const units = ["B", "KB", "MB", "GB"]
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`
}
