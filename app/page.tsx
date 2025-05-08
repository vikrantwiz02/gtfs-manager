import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FileUploader } from "@/components/file-uploader"
import { RecentFiles } from "@/components/recent-files"
import { ArrowRight, Bus, Database, FileText, Map, TrendingUp } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto py-10 px-4 sm:px-6">
        <div className="flex flex-col gap-8">
          <div className="space-y-2 text-center max-w-3xl mx-auto">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent sm:text-5xl">
              GTFS Manager
            </h1>
            <p className="text-muted-foreground text-lg">
              A powerful platform to upload, validate, and manage your transit data
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 dark:from-blue-950 dark:to-blue-900 dark:border-blue-800 hover:shadow-md transition-all">
              <CardHeader className="pb-2">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-800 flex items-center justify-center mb-2">
                  <FileText className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                </div>
                <CardTitle>Upload</CardTitle>
                <CardDescription>Import your GTFS data</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Upload your transit feed data in GTFS format for validation and management.
              </CardContent>
              <CardFooter>
                <Button
                  variant="ghost"
                  className="gap-1 text-blue-600 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-200 p-0"
                >
                  Get started <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 dark:from-purple-950 dark:to-purple-900 dark:border-purple-800 hover:shadow-md transition-all">
              <CardHeader className="pb-2">
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-800 flex items-center justify-center mb-2">
                  <Database className="h-6 w-6 text-purple-600 dark:text-purple-300" />
                </div>
                <CardTitle>Validate</CardTitle>
                <CardDescription>Check data integrity</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Ensure your GTFS data meets specifications and is free of errors.
              </CardContent>
              <CardFooter>
                <Button
                  variant="ghost"
                  className="gap-1 text-purple-600 dark:text-purple-300 hover:text-purple-700 dark:hover:text-purple-200 p-0"
                >
                  Learn more <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200 dark:from-emerald-950 dark:to-emerald-900 dark:border-emerald-800 hover:shadow-md transition-all">
              <CardHeader className="pb-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-800 flex items-center justify-center mb-2">
                  <Map className="h-6 w-6 text-emerald-600 dark:text-emerald-300" />
                </div>
                <CardTitle>Visualize</CardTitle>
                <CardDescription>See your network</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Visualize your transit network with interactive maps and diagrams.
              </CardContent>
              <CardFooter>
                <Button
                  variant="ghost"
                  className="gap-1 text-emerald-600 dark:text-emerald-300 hover:text-emerald-700 dark:hover:text-emerald-200 p-0"
                >
                  Explore <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 dark:from-amber-950 dark:to-amber-900 dark:border-amber-800 hover:shadow-md transition-all">
              <CardHeader className="pb-2">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-800 flex items-center justify-center mb-2">
                  <TrendingUp className="h-6 w-6 text-amber-600 dark:text-amber-300" />
                </div>
                <CardTitle>Analyze</CardTitle>
                <CardDescription>Gain insights</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Analyze your transit data to discover patterns and opportunities.
              </CardContent>
              <CardFooter>
                <Button
                  variant="ghost"
                  className="gap-1 text-amber-600 dark:text-amber-300 hover:text-amber-700 dark:hover:text-amber-200 p-0"
                >
                  Discover <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          </div>

          <div className="grid gap-8 md:grid-cols-5 mt-4">
            <Card className="md:col-span-2 border-indigo-200 dark:border-indigo-800 hover:shadow-md transition-all">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bus className="h-5 w-5 text-indigo-500" />
                  Upload GTFS Files
                </CardTitle>
                <CardDescription>Upload your GTFS zip files to validate and manage transit data</CardDescription>
              </CardHeader>
              <CardContent>
                <FileUploader />
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button
                  variant="outline"
                  className="border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                >
                  Learn about GTFS
                </Button>
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">Upload History</Button>
              </CardFooter>
            </Card>

            <Card className="md:col-span-3 border-purple-200 dark:border-purple-800 hover:shadow-md transition-all">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-500" />
                  Recent Activity
                </CardTitle>
                <CardDescription>Your recent GTFS data management activities</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <RecentFiles />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
