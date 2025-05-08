"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Upload, CheckCircle2, AlertTriangle, FileUp, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { uploadGtfsFile } from "@/app/actions/upload-actions"

export function FileUploader() {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [showValidationDialog, setShowValidationDialog] = useState(false)
  const [validationResults, setValidationResults] = useState<{
    valid: boolean
    errors: { file: string; message: string; type: string }[]
    warnings: { file: string; message: string; type: string }[]
    notices: { file: string; message: string; type: string }[]
  }>({ valid: true, errors: [], warnings: [], notices: [] })
  const { toast } = useToast()
  const router = useRouter()

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileUpload(e.target.files[0])
    }
  }

  const handleFileUpload = async (file: File) => {
    // Check if file is a zip file
    if (!file.name.endsWith(".zip")) {
      toast({
        title: "Invalid file format",
        description: "Please upload a ZIP file containing GTFS data",
        variant: "destructive",
      })
      return
    }

    setIsUploading(true)
    setUploadProgress(0)

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 5
      })
    }, 100)

    try {
      // Create form data
      const formData = new FormData()
      formData.append("file", file)

      // Upload file using server action
      const result = await uploadGtfsFile(formData)

      // Complete progress
      clearInterval(progressInterval)
      setUploadProgress(100)

      if (!result.success) {
        // Show validation errors
        if (result.validationResult) {
          setValidationResults(result.validationResult)
          setShowValidationDialog(true)
        } else {
          toast({
            title: "Upload failed",
            description: result.error || "An error occurred during upload",
            variant: "destructive",
          })
          setIsUploading(false)
          setUploadProgress(0)
        }
      } else {
        // Successful upload
        setTimeout(() => {
          setIsUploading(false)
          setUploadProgress(0)
          toast({
            title: "Upload successful",
            description: `${file.name} has been validated and uploaded successfully`,
          })
          router.push(`/files/${result.feedId}`)
        }, 500)
      }
    } catch (error) {
      clearInterval(progressInterval)
      console.error("Error uploading file:", error)
      toast({
        title: "Upload failed",
        description: "An error occurred during upload",
        variant: "destructive",
      })
      setIsUploading(false)
      setUploadProgress(0)
    }
  }

  const handleContinueWithErrors = () => {
    setShowValidationDialog(false)
    setIsUploading(false)
    setUploadProgress(0)

    toast({
      title: "Upload completed with warnings",
      description: "The GTFS data has been uploaded but contains validation issues",
      variant: "warning",
    })

    router.push(`/files/new-upload-with-errors`)
  }

  const handleCancelUpload = () => {
    setShowValidationDialog(false)
    setIsUploading(false)
    setUploadProgress(0)

    toast({
      title: "Upload cancelled",
      description: "Please fix the validation errors and try again",
    })
  }

  return (
    <>
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 ${
          isDragging
            ? "border-indigo-400 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/50"
            : "border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isUploading ? (
          <div className="space-y-4">
            <div className="flex justify-center">
              {uploadProgress < 100 ? (
                <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center animate-pulse">
                  <FileUp className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Progress
                value={uploadProgress}
                className="h-2 w-full bg-slate-200 dark:bg-slate-700"
                indicatorClassName={uploadProgress < 100 ? "bg-indigo-500" : "bg-green-500"}
              />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {uploadProgress < 100 ? "Uploading..." : "Validating GTFS data..."}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center mb-4">
                <Upload className="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
            <h3 className="text-xl font-semibold mb-2 text-slate-800 dark:text-slate-200">
              Drag and drop your GTFS file
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Upload a ZIP file containing your GTFS data for validation and management
            </p>
            <div className="flex justify-center">
              <label htmlFor="file-upload">
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  <FileUp className="h-4 w-4 mr-2" />
                  Select File
                </Button>
                <input id="file-upload" type="file" accept=".zip" className="sr-only" onChange={handleFileChange} />
              </label>
            </div>
          </>
        )}
      </div>

      {/* Validation Error Dialog */}
      <Dialog open={showValidationDialog} onOpenChange={setShowValidationDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              GTFS Validation Issues
            </DialogTitle>
            <DialogDescription>The uploaded GTFS data contains the following validation issues:</DialogDescription>
          </DialogHeader>

          <div className="max-h-[300px] overflow-y-auto my-4 pr-2">
            <div className="space-y-3">
              {validationResults.errors.map((error, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-50 border border-red-200 dark:bg-red-950/50 dark:border-red-800"
                >
                  <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center shrink-0">
                    <X className="h-4 w-4 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant="outline"
                        className="bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-800"
                      >
                        {error.file}
                      </Badge>
                      <span className="text-red-700 dark:text-red-400 text-sm font-medium">Error</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{error.message}</p>
                  </div>
                </div>
              ))}

              {validationResults.warnings.map((warning, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/50 dark:border-amber-800"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center shrink-0">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant="outline"
                        className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800"
                      >
                        {warning.file}
                      </Badge>
                      <span className="text-amber-700 dark:text-amber-400 text-sm font-medium">Warning</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{warning.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={handleCancelUpload} className="w-full sm:w-auto">
              Cancel Upload
            </Button>
            <Button
              onClick={handleContinueWithErrors}
              disabled={validationResults.errors.length > 0}
              className={
                validationResults.errors.length > 0
                  ? "w-full sm:w-auto bg-slate-400 text-white cursor-not-allowed"
                  : "w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white"
              }
            >
              {validationResults.errors.length > 0 ? "Fix Errors Required" : "Continue with Warnings"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
