"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { FileText, Search, AlertTriangle, CheckCircle, Clock, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function RecentFiles() {
  const [searchTerm, setSearchTerm] = useState("")
  const [files, setFiles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        setLoading(true)
        console.log("Fetching files with search term:", searchTerm)

        const response = await fetch(`/api/feeds?limit=10&search=${encodeURIComponent(searchTerm)}`)

        console.log("Response status:", response.status)

        if (!response.ok) {
          const errorText = await response.text()
          console.error("API response error:", response.status, errorText)
          throw new Error(`Failed to fetch files: ${response.status} ${errorText || response.statusText}`)
        }

        const data = await response.json()
        console.log("Fetched data:", data)
        setFiles(data.feeds || [])
        setLoading(false)
        setError(null)
      } catch (err) {
        console.error("Error fetching files:", err)
        setError(err instanceof Error ? err.message : "Failed to load recent files")
        setFiles([])
        setLoading(false)
      }
    }

    // Debounce search
    const timer = setTimeout(() => {
      fetchFiles()
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  // Filter data based on search term (client-side filtering as backup)
  const filteredFiles = files.filter((file) => file?.name?.toLowerCase().includes(searchTerm.toLowerCase()))

  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            placeholder="Search files..."
            className="pl-8 w-full border-slate-200 dark:border-slate-700 focus-visible:ring-indigo-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" className="gap-2 border-slate-200 dark:border-slate-700">
          <Filter className="h-4 w-4" /> Filter
        </Button>
      </div>

      <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-800">
              <TableRow className="hover:bg-slate-100 dark:hover:bg-slate-700">
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Name</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Upload Date</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Status</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Routes</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Stops</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">Trips</TableHead>
                <TableHead className="font-semibold text-slate-600 dark:text-slate-300">User</TableHead>
                <TableHead className="text-right font-semibold text-slate-600 dark:text-slate-300">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center animate-pulse">
                        <Clock className="h-6 w-6 text-slate-400" />
                      </div>
                      <p>Loading files...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                        <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                      </div>
                      <p>{error}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setLoading(true)
                          setError(null)
                          setTimeout(() => {
                            // Show sample data for demonstration
                            setFiles([
                              {
                                id: "sample-1",
                                name: "Sample GTFS Data",
                                uploadDate: new Date().toISOString(),
                                status: "active",
                                _count: { routes: 5, stops: 10, trips: 20 },
                                user: { name: "Demo User", image: null },
                              },
                            ])
                            setLoading(false)
                          }, 1000)
                        }}
                        className="mt-2"
                      >
                        Load Sample Data
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredFiles.length > 0 ? (
                filteredFiles.map((file) => (
                  <TableRow key={file.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                          <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <span className="text-slate-800 dark:text-slate-200">{file.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <Clock className="h-4 w-4" />
                        {new Date(file.uploadDate).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      {file.status === "active" ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-800">
                          <CheckCircle className="h-3 w-3 mr-1" /> Valid
                        </Badge>
                      ) : (
                        <Badge className="bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800">
                          <AlertTriangle className="h-3 w-3 mr-1" /> Invalid
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-medium text-slate-700 dark:text-slate-300">
                      {file._count?.routes || 0}
                    </TableCell>
                    <TableCell className="font-medium text-slate-700 dark:text-slate-300">
                      {file._count?.stops || 0}
                    </TableCell>
                    <TableCell className="font-medium text-slate-700 dark:text-slate-300">
                      {file._count?.trips || 0}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={file.user?.image || "/placeholder.svg"} alt={file.user?.name || "User"} />
                          <AvatarFallback className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 text-xs">
                            {file.user?.name
                              ?.split(" ")
                              .map((n: string) => n[0])
                              .join("") || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {file.user?.name || "Unknown User"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/files/${file.id}`}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:text-indigo-300 dark:hover:bg-indigo-950"
                        >
                          View
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-slate-500 dark:text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        <Search className="h-6 w-6 text-slate-400" />
                      </div>
                      <p>No files found matching your search</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setLoading(true)
                          setTimeout(() => {
                            // Show sample data for demonstration
                            setFiles([
                              {
                                id: "sample-1",
                                name: "Sample GTFS Data",
                                uploadDate: new Date().toISOString(),
                                status: "active",
                                _count: { routes: 5, stops: 10, trips: 20 },
                                user: { name: "Demo User", image: null },
                              },
                            ])
                            setLoading(false)
                          }, 1000)
                        }}
                        className="mt-2"
                      >
                        Load Sample Data
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
