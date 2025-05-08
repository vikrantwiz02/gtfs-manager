"use client"

import { useState, useEffect } from "react"
import { AlertTriangle, CheckCircle, AlertCircle, Info } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Skeleton } from "@/components/ui/skeleton"

export function ValidationResults({ id }: { id: string }) {
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchValidationResults = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/feeds/${id}/validation`)

        if (!response.ok) {
          throw new Error("Failed to fetch validation results")
        }

        const data = await response.json()
        setResults(data)
        setLoading(false)
      } catch (err) {
        console.error("Error fetching validation results:", err)
        setError("Failed to load validation results")
        setLoading(false)
      }
    }

    fetchValidationResults()
  }, [id])

  if (loading) {
    return <ValidationResultsLoading />
  }

  if (error || !results) {
    return (
      <div className="bg-red-50 dark:bg-red-950/30 p-6 rounded-xl border border-red-200 dark:border-red-800 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500 dark:text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error Loading Validation Results</h3>
        <p className="text-red-600 dark:text-red-400">{error || "Results not found"}</p>
      </div>
    )
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return (
          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
            <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
        )
      case "warning":
        return (
          <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
        )
      case "error":
        return (
          <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
          </div>
        )
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        )
    }
  }

  const getItemIcon = (type: string) => {
    switch (type) {
      case "success":
        return (
          <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center shrink-0">
            <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
        )
      case "warning":
        return (
          <div className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center shrink-0">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          </div>
        )
      case "error":
        return (
          <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
          </div>
        )
      case "notice":
        return (
          <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center shrink-0">
            <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
        )
      default:
        return (
          <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center shrink-0">
            <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
        )
    }
  }

  const getItemClass = (type: string) => {
    switch (type) {
      case "success":
        return "bg-emerald-50 border-emerald-100 dark:bg-emerald-950/30 dark:border-emerald-900"
      case "warning":
        return "bg-amber-50 border-amber-100 dark:bg-amber-950/30 dark:border-amber-900"
      case "error":
        return "bg-red-50 border-red-100 dark:bg-red-950/30 dark:border-red-900"
      case "notice":
        return "bg-blue-50 border-blue-100 dark:bg-blue-950/30 dark:border-blue-900"
      default:
        return "bg-slate-50 border-slate-100 dark:bg-slate-800 dark:border-slate-700"
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-slate-200 dark:border-slate-700 hover:shadow-md transition-all overflow-hidden">
          <CardHeader className="pb-2 bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-950 dark:to-indigo-900 border-b border-indigo-200 dark:border-indigo-800">
            <CardTitle className="text-2xl text-indigo-700 dark:text-indigo-300">{results.score}%</CardTitle>
            <CardDescription className="text-indigo-600/70 dark:text-indigo-400/70">Overall Score</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Progress
              value={results.score}
              className="h-2 bg-indigo-100 dark:bg-indigo-900"
              indicatorClassName="bg-indigo-600 dark:bg-indigo-400"
            />
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 hover:shadow-md transition-all overflow-hidden">
          <CardHeader className="pb-2 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-b border-red-200 dark:border-red-800">
            <CardTitle className="text-2xl text-red-700 dark:text-red-300">{results.errors}</CardTitle>
            <CardDescription className="text-red-600/70 dark:text-red-400/70">Critical Errors</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Progress
              value={results.errors > 0 ? 100 : 0}
              className="h-2 bg-red-100 dark:bg-red-900"
              indicatorClassName="bg-red-600 dark:bg-red-400"
            />
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 hover:shadow-md transition-all overflow-hidden">
          <CardHeader className="pb-2 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950 dark:to-amber-900 border-b border-amber-200 dark:border-amber-800">
            <CardTitle className="text-2xl text-amber-700 dark:text-amber-300">{results.warnings}</CardTitle>
            <CardDescription className="text-amber-600/70 dark:text-amber-400/70">Warnings</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Progress
              value={results.warnings > 0 ? 100 : 0}
              className="h-2 bg-amber-100 dark:bg-amber-900"
              indicatorClassName="bg-amber-600 dark:bg-amber-400"
            />
          </CardContent>
        </Card>

        <Card className="border-slate-200 dark:border-slate-700 hover:shadow-md transition-all overflow-hidden">
          <CardHeader className="pb-2 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-b border-blue-200 dark:border-blue-800">
            <CardTitle className="text-2xl text-blue-700 dark:text-blue-300">{results.notices}</CardTitle>
            <CardDescription className="text-blue-600/70 dark:text-blue-400/70">Notices</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Progress
              value={results.notices > 0 ? 100 : 0}
              className="h-2 bg-blue-100 dark:bg-blue-900"
              indicatorClassName="bg-blue-600 dark:bg-blue-400"
            />
          </CardContent>
        </Card>
      </div>

      <Accordion
        type="multiple"
        defaultValue={results.categories.map((_: any, index: number) => `item-${index}`)}
        className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
      >
        {results.categories.map((category: any, index: number) => (
          <AccordionItem key={index} value={`item-${index}`} className="border-slate-200 dark:border-slate-700 px-1">
            <AccordionTrigger className="flex items-center gap-3 py-4 px-3 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-lg transition-colors">
              {getStatusIcon(category.status)}
              <span className="text-lg font-medium text-slate-800 dark:text-slate-200">{category.name}</span>
              <div className="ml-auto flex items-center gap-2">
                {category.items.filter((item: any) => item.type === "error").length > 0 && (
                  <Badge className="bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-800">
                    {category.items.filter((item: any) => item.type === "error").length} Errors
                  </Badge>
                )}
                {category.items.filter((item: any) => item.type === "warning").length > 0 && (
                  <Badge className="bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-800">
                    {category.items.filter((item: any) => item.type === "warning").length} Warnings
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="space-y-3 mt-2">
                {category.items.map((item: any, itemIndex: number) => (
                  <div
                    key={itemIndex}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${getItemClass(item.type)}`}
                  >
                    {getItemIcon(item.type)}
                    <span className="text-slate-700 dark:text-slate-300">{item.message}</span>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}

function ValidationResultsLoading() {
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array(4)
          .fill(0)
          .map((_, i) => (
            <Card key={i} className="border-slate-200 dark:border-slate-700 overflow-hidden">
              <CardHeader className="pb-2 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent className="pt-4">
                <Skeleton className="h-2 w-full" />
              </CardContent>
            </Card>
          ))}
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden p-4">
        {Array(3)
          .fill(0)
          .map((_, i) => (
            <div key={i} className="mb-4">
              <div className="flex items-center gap-3 mb-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-6 w-40" />
                <div className="ml-auto flex items-center gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
              <div className="pl-11 space-y-3">
                {Array(2)
                  .fill(0)
                  .map((_, j) => (
                    <Skeleton key={j} className="h-12 w-full rounded-lg" />
                  ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}
