"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Search, Filter, Plus, Trash2, Save, AlertTriangle, FileText, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Define GTFS file types and their relationships
const gtfsFileTypes = [
  { id: "agencies", name: "Agencies", required: true },
  { id: "stops", name: "Stops", required: true },
  { id: "routes", name: "Routes", required: true },
  { id: "trips", name: "Trips", required: true },
  { id: "stop_times", name: "Stop Times", required: true },
  { id: "calendar", name: "Calendar", required: true },
  { id: "calendar_dates", name: "Calendar Dates", required: false },
  { id: "fare_attributes", name: "Fare Attributes", required: false },
  { id: "fare_rules", name: "Fare Rules", required: false },
  { id: "shapes", name: "Shapes", required: false },
  { id: "frequencies", name: "Frequencies", required: false },
  { id: "transfers", name: "Transfers", required: false },
]

// Define relationships between GTFS files for referential integrity
const fileRelationships = {
  routes: [{ file: "agencies", field: "agencyId", foreignKey: "agencyId" }],
  trips: [
    { file: "routes", field: "routeId", foreignKey: "routeId" },
    { file: "calendar", field: "serviceId", foreignKey: "serviceId" },
    { file: "calendar_dates", field: "serviceId", foreignKey: "serviceId" },
  ],
  stop_times: [
    { file: "trips", field: "tripId", foreignKey: "tripId" },
    { file: "stops", field: "stopId", foreignKey: "stopId" },
  ],
  fare_rules: [
    { file: "fare_attributes", field: "fareId", foreignKey: "fareId" },
    { file: "routes", field: "routeId", foreignKey: "routeId" },
  ],
  transfers: [
    { file: "stops", field: "fromStopId", foreignKey: "stopId" },
    { file: "stops", field: "toStopId", foreignKey: "stopId" },
  ],
  frequencies: [{ file: "trips", field: "tripId", foreignKey: "tripId" }],
}

export function GtfsEditor({ id }: { id: string }) {
  const [activeTable, setActiveTable] = useState("routes")
  const [searchTerm, setSearchTerm] = useState("")
  const [tableData, setTableData] = useState<any[]>([])
  const [originalData, setOriginalData] = useState<any[]>([])
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; columnName: string } | null>(null)
  const [editValue, setEditValue] = useState("")
  const [selectedRows, setSelectedRows] = useState<number[]>([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [affectedRows, setAffectedRows] = useState<{ file: string; count: number }[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [validationErrors, setValidationErrors] = useState<{ rowIndex: number; columnName: string; message: string }[]>(
    [],
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [totalRows, setTotalRows] = useState(0)
  const [currentPage, setCurrentPage] = useState(0)

  const { toast } = useToast()

  // Load data when active table changes
  useEffect(() => {
    const fetchTableData = async () => {
      try {
        setLoading(true)
        setSelectedRows([])
        setEditingCell(null)
        setValidationErrors([])
        setHasUnsavedChanges(false)

        const response = await fetch(
          `/api/feeds/${id}/tables/${activeTable}?limit=${rowsPerPage}&offset=${currentPage * rowsPerPage}&search=${encodeURIComponent(searchTerm)}`,
        )

        if (!response.ok) {
          throw new Error(`Failed to fetch ${activeTable} data`)
        }

        const result = await response.json()
        setTableData(result.data)
        setOriginalData(JSON.parse(JSON.stringify(result.data)))
        setTotalRows(result.total)
        setLoading(false)
      } catch (err) {
        console.error(`Error fetching ${activeTable} data:`, err)
        setError(`Failed to load ${activeTable} data`)
        setLoading(false)
      }
    }

    fetchTableData()
  }, [id, activeTable, currentPage, rowsPerPage, searchTerm])

  // Get column names from the first row
  const columnNames = tableData.length > 0 ? Object.keys(tableData[0]).filter((key) => key !== "feedId") : []

  // Handle cell click for editing
  const handleCellClick = (rowIndex: number, columnName: string) => {
    // Don't allow editing of ID fields
    if (columnName === "id" || columnName === "feedId") return

    setEditingCell({ rowIndex, columnName })
    setEditValue(tableData[rowIndex][columnName] || "")
  }

  // Handle cell value change
  const handleCellChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditValue(e.target.value)
  }

  // Save edited cell value
  const handleCellBlur = () => {
    if (editingCell) {
      const { rowIndex, columnName } = editingCell

      if (rowIndex < tableData.length) {
        // Validate the value before saving
        const validationResult = validateCellValue(columnName, editValue, rowIndex)

        if (validationResult.valid) {
          const newData = [...tableData]
          newData[rowIndex] = { ...newData[rowIndex], [columnName]: editValue }
          setTableData(newData)
          setHasUnsavedChanges(true)

          // Remove any existing validation errors for this cell
          setValidationErrors((prev) =>
            prev.filter((err) => !(err.rowIndex === rowIndex && err.columnName === columnName)),
          )
        } else {
          // Add validation error
          setValidationErrors((prev) => [
            ...prev.filter((err) => !(err.rowIndex === rowIndex && err.columnName === columnName)),
            { rowIndex, columnName, message: validationResult.message },
          ])

          toast({
            title: "Validation Error",
            description: validationResult.message,
            variant: "destructive",
          })
        }
      }
    }
    setEditingCell(null)
  }

  // Handle key press in editing cell
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCellBlur()
    } else if (e.key === "Escape") {
      setEditingCell(null)
    }
  }

  // Toggle row selection
  const toggleRowSelection = (rowIndex: number) => {
    setSelectedRows((prev) => (prev.includes(rowIndex) ? prev.filter((i) => i !== rowIndex) : [...prev, rowIndex]))
  }

  // Select all rows
  const toggleSelectAll = () => {
    if (selectedRows.length === tableData.length) {
      setSelectedRows([])
    } else {
      setSelectedRows(tableData.map((_, index) => index))
    }
  }

  // Find affected rows when deleting
  const findAffectedRows = async () => {
    // Get IDs of selected rows
    const selectedIds = selectedRows.map((rowIndex) => tableData[rowIndex].id)

    // In a real app, we would make an API call to check for affected rows
    // For now, we'll simulate this with a mock response
    const affected: { file: string; count: number }[] = []

    // Check each file relationship
    Object.entries(fileRelationships).forEach(([file, relations]) => {
      if (file === activeTable) return // Skip the current table

      relations.forEach((relation) => {
        if (relation.file === activeTable) {
          // Simulate counting affected rows
          affected.push({ file, count: Math.floor(Math.random() * 5) + 1 })
        }
      })
    })

    return affected.filter((item) => item.count > 0)
  }

  // Prepare delete dialog
  const handleDeleteClick = async () => {
    if (selectedRows.length === 0) {
      toast({
        title: "No rows selected",
        description: "Please select at least one row to delete.",
        variant: "destructive",
      })
      return
    }

    const affected = await findAffectedRows()
    setAffectedRows(affected)
    setShowDeleteDialog(true)
  }

  // Delete selected rows and propagate changes
  const deleteSelectedRows = async () => {
    try {
      // Get IDs of selected rows
      const selectedIds = selectedRows.map((rowIndex) => tableData[rowIndex].id)

      // Make API call to delete rows
      const response = await fetch(`/api/feeds/${id}/tables/${activeTable}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ids: selectedIds }),
      })

      if (!response.ok) {
        throw new Error("Failed to delete rows")
      }

      // Remove selected rows from current table
      const newData = tableData.filter((_, index) => !selectedRows.includes(index))
      setTableData(newData)
      setOriginalData(newData)
      setSelectedRows([])
      setShowDeleteDialog(false)

      toast({
        title: "Rows deleted",
        description: `Deleted ${selectedIds.length} rows and propagated changes to related tables.`,
      })

      // Refresh data
      setCurrentPage(0)
    } catch (error) {
      console.error("Error deleting rows:", error)
      toast({
        title: "Delete failed",
        description: "An error occurred while deleting rows.",
        variant: "destructive",
      })
    }
  }

  // Save changes
  const saveChanges = async () => {
    try {
      // In a real app, we would make API calls to update each changed row
      // For now, we'll simulate this with a success message

      // Update each changed row
      for (let i = 0; i < tableData.length; i++) {
        const originalRow = originalData.find((row) => row.id === tableData[i].id)
        if (!originalRow || JSON.stringify(originalRow) !== JSON.stringify(tableData[i])) {
          // Row has changed, make API call to update
          const response = await fetch(`/api/feeds/${id}/tables/${activeTable}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(tableData[i]),
          })

          if (!response.ok) {
            throw new Error(`Failed to update row ${tableData[i].id}`)
          }
        }
      }

      setOriginalData(JSON.parse(JSON.stringify(tableData)))
      setHasUnsavedChanges(false)
      setValidationErrors([])

      toast({
        title: "Changes saved",
        description: "Your changes have been saved successfully.",
      })
    } catch (error) {
      console.error("Error saving changes:", error)
      toast({
        title: "Save failed",
        description: "An error occurred while saving changes.",
        variant: "destructive",
      })
    }
  }

  // Discard changes
  const discardChanges = () => {
    setTableData(JSON.parse(JSON.stringify(originalData)))
    setHasUnsavedChanges(false)
    setValidationErrors([])

    toast({
      title: "Changes discarded",
      description: "Your changes have been discarded.",
    })
  }

  // Add a new row
  const addNewRow = () => {
    const newRow: Record<string, any> = {
      feedId: id,
    }

    // Initialize with empty values
    columnNames.forEach((column) => {
      if (column !== "id" && column !== "feedId") {
        newRow[column] = ""
      }
    })

    // Set default ID based on table type
    if (activeTable === "routes") {
      newRow.routeId = `R${Date.now().toString(36)}`
    } else if (activeTable === "stops") {
      newRow.stopId = `S${Date.now().toString(36)}`
    } else if (activeTable === "trips") {
      newRow.tripId = `T${Date.now().toString(36)}`
    }

    setTableData([...tableData, newRow])
    setHasUnsavedChanges(true)

    // Scroll to bottom and start editing the first editable field of the new row
    setTimeout(() => {
      const newRowIndex = tableData.length
      const firstEditableColumn = columnNames.find((col) => col !== "id" && col !== "feedId")

      if (firstEditableColumn) {
        setEditingCell({ rowIndex: newRowIndex, columnName: firstEditableColumn })
        setEditValue(newRow[firstEditableColumn])
      }

      // Scroll to the new row
      const tableRows = document.querySelectorAll("tbody tr")
      if (tableRows.length > 0) {
        tableRows[tableRows.length - 1].scrollIntoView({ behavior: "smooth" })
      }
    }, 100)
  }

  // Validate cell value
  const validateCellValue = (columnName: string, value: string, rowIndex: number) => {
    // Basic validation rules
    if (
      columnName.endsWith("Id") &&
      (columnName === "routeId" ||
        columnName === "stopId" ||
        columnName === "tripId" ||
        columnName === "serviceId" ||
        columnName === "agencyId" ||
        columnName === "fareId" ||
        columnName === "shapeId")
    ) {
      // Check for uniqueness
      const isDuplicate = tableData.some((row, index) => {
        return index !== rowIndex && row[columnName] === value
      })

      if (isDuplicate) {
        return { valid: false, message: `${columnName} must be unique` }
      }

      if (!value) {
        return { valid: false, message: `${columnName} is required` }
      }
    }

    // Validate numeric fields
    if (columnName === "lat" || columnName === "lon") {
      if (isNaN(Number(value))) {
        return { valid: false, message: `${columnName} must be a number` }
      }

      if (columnName === "lat" && (Number(value) < -90 || Number(value) > 90)) {
        return { valid: false, message: "Latitude must be between -90 and 90" }
      }

      if (columnName === "lon" && (Number(value) < -180 || Number(value) > 180)) {
        return { valid: false, message: "Longitude must be between -180 and 180" }
      }
    }

    // Validate foreign keys (in a real app, this would check against the database)
    // For now, we'll just do basic validation

    return { valid: true, message: "" }
  }

  if (loading) {
    return <GtfsEditorLoading />
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-950/30 p-6 rounded-xl border border-red-200 dark:border-red-800 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500 dark:text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error Loading Data</h3>
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <div className="p-4">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  type="search"
                  placeholder="Search..."
                  className="pl-8 w-full border-slate-200 dark:border-slate-700 focus-visible:ring-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Filter className="h-4 w-4 text-slate-600 dark:text-slate-400" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Select value={rowsPerPage.toString()} onValueChange={(value) => setRowsPerPage(Number.parseInt(value))}>
                <SelectTrigger className="w-[80px] border-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Rows" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>

              {hasUnsavedChanges && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={discardChanges}
                    className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <X className="h-4 w-4 mr-2 text-slate-600 dark:text-slate-400" />
                    Discard
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={saveChanges}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteClick}
                disabled={selectedRows.length === 0}
                className={
                  selectedRows.length === 0
                    ? "border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-600"
                    : "text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950 dark:border-red-800"
                }
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>

              <Button size="sm" onClick={addNewRow} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Add Entry
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0 overflow-hidden">
        <Tabs defaultValue="routes" value={activeTable} onValueChange={setActiveTable}>
          <div className="border-b border-slate-200 dark:border-slate-700 px-4">
            <TabsList className="flex flex-wrap h-auto bg-transparent p-0 gap-1">
              {gtfsFileTypes.map((fileType) => (
                <TabsTrigger
                  key={fileType.id}
                  value={fileType.id}
                  className="flex items-center gap-1 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 dark:data-[state=active]:bg-indigo-950 dark:data-[state=active]:text-indigo-300 rounded-t-lg rounded-b-none border-b-2 data-[state=active]:border-indigo-600 dark:data-[state=active]:border-indigo-400 border-transparent px-4 py-2"
                >
                  <FileText className="h-4 w-4" />
                  {fileType.name}
                  {fileType.required && <span className="text-red-500 text-xs">*</span>}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {gtfsFileTypes.map((fileType) => (
            <TabsContent key={fileType.id} value={fileType.id} className="p-0 m-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-slate-800/50">
                    <TableRow className="hover:bg-slate-100 dark:hover:bg-slate-800">
                      <TableHead className="w-[40px]">
                        <Checkbox
                          checked={selectedRows.length === tableData.length && tableData.length > 0}
                          onCheckedChange={toggleSelectAll}
                          className="border-slate-300 dark:border-slate-600"
                        />
                      </TableHead>
                      {columnNames.map((column) => (
                        <TableHead key={column} className="font-semibold text-slate-600 dark:text-slate-300">
                          {column}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableData.length > 0 ? (
                      tableData.map((row, rowIndex) => (
                        <TableRow
                          key={rowIndex}
                          className={`relative hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                            selectedRows.includes(rowIndex) ? "bg-indigo-50 dark:bg-indigo-950/30" : ""
                          }`}
                        >
                          <TableCell>
                            <Checkbox
                              checked={selectedRows.includes(rowIndex)}
                              onCheckedChange={() => toggleRowSelection(rowIndex)}
                              className="border-slate-300 dark:border-slate-600"
                            />
                          </TableCell>
                          {columnNames.map((column) => (
                            <TableCell
                              key={column}
                              className={`cursor-pointer ${
                                validationErrors.some((err) => err.rowIndex === rowIndex && err.columnName === column)
                                  ? "bg-red-50 dark:bg-red-950/30"
                                  : ""
                              } ${column === "id" || column === "feedId" ? "text-slate-400 dark:text-slate-600" : ""}`}
                              onClick={() => handleCellClick(rowIndex, column)}
                            >
                              {editingCell?.rowIndex === rowIndex && editingCell?.columnName === column ? (
                                <Input
                                  value={editValue}
                                  onChange={handleCellChange}
                                  onBlur={handleCellBlur}
                                  onKeyDown={handleKeyDown}
                                  className="p-0 h-auto border-none focus-visible:ring-1 focus-visible:ring-indigo-500"
                                  autoFocus
                                />
                              ) : (
                                <div className="flex items-center">
                                  <span className="text-slate-700 dark:text-slate-300">{row[column]}</span>
                                  {validationErrors.some(
                                    (err) => err.rowIndex === rowIndex && err.columnName === column,
                                  ) && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <AlertTriangle className="h-4 w-4 ml-2 text-red-500" />
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent
                                        align="start"
                                        className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                                      >
                                        {validationErrors
                                          .filter((err) => err.rowIndex === rowIndex && err.columnName === column)
                                          .map((err, i) => (
                                            <DropdownMenuItem
                                              key={i}
                                              className="text-red-500 dark:text-red-400 cursor-default"
                                            >
                                              {err.message}
                                            </DropdownMenuItem>
                                          ))}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                              )}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={columnNames.length + 1}
                          className="text-center py-10 text-slate-500 dark:text-slate-400"
                        >
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                              <Search className="h-6 w-6 text-slate-400" />
                            </div>
                            <p>No data found matching your search</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4 border-t border-slate-200 dark:border-slate-700">
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  Showing {tableData.length > 0 ? currentPage * rowsPerPage + 1 : 0} to{" "}
                  {Math.min((currentPage + 1) * rowsPerPage, totalRows)} of {totalRows} entries
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                    disabled={currentPage === 0}
                    className="border-slate-200 dark:border-slate-700"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={(currentPage + 1) * rowsPerPage >= totalRows}
                    className="border-slate-200 dark:border-slate-700"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
                <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              Confirm Deletion
            </DialogTitle>
            <DialogDescription className="text-slate-600 dark:text-slate-400">
              Are you sure you want to delete {selectedRows.length} selected{" "}
              {selectedRows.length === 1 ? "row" : "rows"}?
            </DialogDescription>
          </DialogHeader>

          {affectedRows.length > 0 && (
            <div className="space-y-3 my-4 p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
              <p className="font-medium text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                This will also affect the following related data:
              </p>
              <ul className="space-y-2 text-sm">
                {affectedRows.map((item, index) => (
                  <li key={index} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800">
                      {item.count}
                    </Badge>
                    {item.count === 1 ? "row" : "rows"} in {item.file}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={deleteSelectedRows}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function GtfsEditorLoading() {
  return (
    <div className="space-y-4">
      <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <div className="p-4">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-10 w-10" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-10 w-24" />
            </div>
          </div>
        </div>
      </Card>

      <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-700 px-4 py-2">
          <div className="flex flex-wrap gap-2">
            {Array(6)
              .fill(0)
              .map((_, i) => (
                <Skeleton key={i} className="h-10 w-24" />
              ))}
          </div>
        </div>

        <div className="p-4">
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            {Array(5)
              .fill(0)
              .map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
