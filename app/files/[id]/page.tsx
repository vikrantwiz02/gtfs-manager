import Link from "next/link"
import { ChevronLeft, Download, Edit, Trash2, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileDetails } from "@/components/file-details"
import { ValidationResults } from "@/components/validation-results"
import { GtfsEditor } from "@/components/gtfs-editor"
import { NetworkVisualization } from "@/components/network-visualization"

export default function FilePage({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto py-10 px-4 sm:px-6">
        <div className="flex flex-col gap-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </Button>
              </Link>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">GTFS File Details</h1>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4 mr-2 text-slate-600 dark:text-slate-400" />
                Export
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Edit className="h-4 w-4 mr-2 text-slate-600 dark:text-slate-400" />
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950 dark:border-red-800"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>

          <FileDetails id={params.id} />

          <Tabs defaultValue="validation" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <TabsTrigger
                value="validation"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
              >
                Validation
              </TabsTrigger>
              <TabsTrigger
                value="editor"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
              >
                Data Editor
              </TabsTrigger>
              <TabsTrigger
                value="visualization"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
              >
                Network Map
              </TabsTrigger>
              <TabsTrigger
                value="export"
                className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
              >
                Export Options
              </TabsTrigger>
            </TabsList>
            <TabsContent value="validation" className="pt-6">
              <ValidationResults id={params.id} />
            </TabsContent>
            <TabsContent value="editor" className="pt-6">
              <GtfsEditor id={params.id} />
            </TabsContent>
            <TabsContent value="visualization" className="pt-6">
              <NetworkVisualization id={params.id} />
            </TabsContent>
            <TabsContent value="export" className="pt-6">
              <div className="bg-white dark:bg-slate-800 rounded-xl p-8 text-center shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-xl font-medium mb-4 text-slate-900 dark:text-slate-100">Export Options</h3>
                <p className="text-slate-600 dark:text-slate-400 mb-8">
                  Export your GTFS data in various formats for different use cases
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-2">
                    <Download className="h-4 w-4" />
                    Original ZIP
                  </Button>
                  <Button className="bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center gap-2">
                    <Download className="h-4 w-4" />
                    Modified ZIP
                  </Button>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2">
                    <ExternalLink className="h-4 w-4" />
                    API Access
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
