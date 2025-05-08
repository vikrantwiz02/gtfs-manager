"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ZoomIn,
  ZoomOut,
  Layers,
  MapPin,
  Route,
  Bus,
  Train,
  TramFrontIcon as Tram,
  SubscriptIcon as Subway,
  ChevronDown,
  Eye,
  EyeOff,
  AlertTriangle,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"

export function NetworkVisualization({ id }: { id: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(1)
  const [activeTab, setActiveTab] = useState("map")
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [showLegend, setShowLegend] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stops, setStops] = useState<any[]>([])
  const [routes, setRoutes] = useState<any[]>([])
  const [routeColors, setRouteColors] = useState<any[]>([])

  // Fetch stops and routes data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch stops
        const stopsResponse = await fetch(`/api/feeds/${id}/tables/stops?limit=1000`)
        if (!stopsResponse.ok) {
          throw new Error("Failed to fetch stops")
        }
        const stopsData = await stopsResponse.json()

        // Fetch routes
        const routesResponse = await fetch(`/api/feeds/${id}/tables/routes?limit=1000`)
        if (!routesResponse.ok) {
          throw new Error("Failed to fetch routes")
        }
        const routesData = await routesResponse.json()

        // Process data
        setStops(stopsData.data)
        setRoutes(routesData.data)

        // Generate route colors
        const colors = routesData.data.map((route: any) => ({
          id: route.routeId,
          name: route.shortName || route.longName || route.routeId,
          color: route.color ? `#${route.color}` : getRandomColor(),
        }))

        setRouteColors(colors)
        setLoading(false)
      } catch (err) {
        console.error("Error fetching network data:", err)
        setError("Failed to load network data")
        setLoading(false)
      }
    }

    fetchData()
  }, [id])

  // Draw network visualization on the canvas
  useEffect(() => {
    if (loading || error) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Set canvas dimensions
    canvas.width = canvas.clientWidth
    canvas.height = canvas.clientHeight

    // Apply zoom and offset
    ctx.save()
    ctx.translate(offset.x, offset.y)
    ctx.scale(zoom, zoom)

    // Draw background
    ctx.fillStyle = "#f8f9fa"
    ctx.fillRect(-offset.x / zoom, -offset.y / zoom, canvas.width / zoom, canvas.height / zoom)

    // Draw grid
    ctx.strokeStyle = "#e9ecef"
    ctx.lineWidth = 1
    const gridSize = 20

    const startX = Math.floor(-offset.x / zoom / gridSize) * gridSize
    const startY = Math.floor(-offset.y / zoom / gridSize) * gridSize
    const endX = startX + Math.ceil(canvas.width / zoom / gridSize) * gridSize
    const endY = startY + Math.ceil(canvas.height / zoom / gridSize) * gridSize

    for (let x = startX; x <= endX; x += gridSize) {
      ctx.beginPath()
      ctx.moveTo(x, startY)
      ctx.lineTo(x, endY)
      ctx.stroke()
    }

    for (let y = startY; y <= endY; y += gridSize) {
      ctx.beginPath()
      ctx.moveTo(startX, y)
      ctx.lineTo(endX, y)
      ctx.stroke()
    }

    // Process stops for visualization
    if (stops.length > 0) {
      // Find min/max lat/lon to scale the map
      const minLat = Math.min(...stops.map((stop) => stop.lat))
      const maxLat = Math.max(...stops.map((stop) => stop.lat))
      const minLon = Math.min(...stops.map((stop) => stop.lon))
      const maxLon = Math.max(...stops.map((stop) => stop.lon))

      // Scale factor to fit the map in the canvas
      const padding = 50
      const scaleX = (canvas.width - padding * 2) / (maxLon - minLon)
      const scaleY = (canvas.height - padding * 2) / (maxLat - minLat)
      const scale = Math.min(scaleX, scaleY) * 0.8

      // Convert lat/lon to canvas coordinates
      const processedStops = stops.map((stop) => ({
        ...stop,
        x: (stop.lon - minLon) * scale + padding,
        y: canvas.height - ((stop.lat - minLat) * scale + padding), // Invert Y axis
      }))

      // Draw routes (simplified for visualization)
      // In a real app, we would use the shapes data to draw the actual route paths
      // For now, we'll just connect stops with the same route
      const routeConnections: any[] = []

      // Simulate route connections
      routes.forEach((route, index) => {
        const routeStops = processedStops.filter((_, i) => i % (index + 2) === 0).slice(0, 5)

        if (routeStops.length >= 2) {
          for (let i = 0; i < routeStops.length - 1; i++) {
            routeConnections.push({
              from: routeStops[i],
              to: routeStops[i + 1],
              color: routeColors[index % routeColors.length]?.color || getRandomColor(),
            })
          }
        }
      })

      // Draw routes
      routeConnections.forEach((connection) => {
        const fromStop = connection.from
        const toStop = connection.to

        ctx.beginPath()

        // Calculate control points for a curved line
        const midX = (fromStop.x + toStop.x) / 2
        const midY = (fromStop.y + toStop.y) / 2
        const dx = toStop.x - fromStop.x
        const dy = toStop.y - fromStop.y
        const normalX = (-dy / Math.sqrt(dx * dx + dy * dy)) * 50
        const normalY = (dx / Math.sqrt(dx * dx + dy * dy)) * 50

        ctx.moveTo(fromStop.x, fromStop.y)
        ctx.quadraticCurveTo(midX + normalX, midY + normalY, toStop.x, toStop.y)

        ctx.strokeStyle = connection.color
        ctx.lineWidth = 4
        ctx.stroke()

        // Add a subtle glow effect
        ctx.strokeStyle = connection.color + "80" // Add transparency
        ctx.lineWidth = 8
        ctx.stroke()
      })

      // Draw stops
      processedStops.forEach((stop) => {
        // Shadow
        ctx.beginPath()
        ctx.arc(stop.x, stop.y, 10, 0, Math.PI * 2)
        ctx.fillStyle = "rgba(0, 0, 0, 0.1)"
        ctx.fill()

        // Outer circle
        ctx.beginPath()
        ctx.arc(stop.x, stop.y, 8, 0, Math.PI * 2)
        ctx.fillStyle = "white"
        ctx.fill()
        ctx.strokeStyle = "#495057"
        ctx.lineWidth = 2
        ctx.stroke()

        // Inner circle
        ctx.beginPath()
        ctx.arc(stop.x, stop.y, 4, 0, Math.PI * 2)
        ctx.fillStyle = "#495057"
        ctx.fill()

        // Label
        if (zoom > 0.7) {
          ctx.font = "12px Inter, system-ui, sans-serif"
          ctx.fillStyle = "#212529"
          ctx.textAlign = "center"
          ctx.shadowColor = "white"
          ctx.shadowBlur = 4
          ctx.fillText(stop.name, stop.x, stop.y + 25)
        }
      })
    }

    ctx.restore()
  }, [zoom, activeTab, offset, loading, error, stops, routes, routeColors])

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 3))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5))
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleMouseLeave = () => {
    setIsDragging(false)
  }

  const resetView = () => {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  // Helper function to generate random colors
  function getRandomColor() {
    const letters = "0123456789ABCDEF"
    let color = "#"
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)]
    }
    return color
  }

  if (loading) {
    return <NetworkVisualizationLoading />
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-950/30 p-6 rounded-xl border border-red-200 dark:border-red-800 text-center">
        <AlertTriangle className="h-10 w-10 text-red-500 dark:text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-red-800 dark:text-red-300 mb-2">Error Loading Network Data</h3>
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <Tabs defaultValue="map" onValueChange={setActiveTab} className="w-full md:w-auto">
          <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <TabsTrigger
              value="map"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
            >
              Map View
            </TabsTrigger>
            <TabsTrigger
              value="schematic"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
            >
              Schematic View
            </TabsTrigger>
            <TabsTrigger
              value="3d"
              className="data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 rounded-lg"
            >
              3D View
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLegend(!showLegend)}
            className="gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {showLegend ? (
              <>
                <EyeOff className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                Hide Legend
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                Show Legend
              </>
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Layers className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                Layers
                <ChevronDown className="h-4 w-4 text-slate-600 dark:text-slate-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
              <DropdownMenuCheckboxItem checked>Stops</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked>Routes</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked>Labels</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem>Service Areas</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem>Time Points</DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex items-center gap-1 border rounded-md border-slate-200 dark:border-slate-700">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleZoomOut}
              className="h-8 w-8 rounded-none rounded-l-md hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ZoomOut className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            </Button>
            <div className="w-20 px-2">
              <Slider
                value={[zoom * 100]}
                min={50}
                max={300}
                step={10}
                onValueChange={(value) => setZoom(value[0] / 100)}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-indigo-600"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleZoomIn}
              className="h-8 w-8 rounded-none rounded-r-md hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ZoomIn className="h-4 w-4 text-slate-600 dark:text-slate-400" />
            </Button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={resetView}
            className="border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Reset
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div
          className="md:col-span-3 bg-white dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative shadow-sm"
          style={{ height: "600px" }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ cursor: isDragging ? "grabbing" : "grab" }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
          />

          {showLegend && routeColors.length > 0 && (
            <div className="absolute bottom-4 left-4 flex flex-col gap-2">
              <Card className="w-auto border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm shadow-lg">
                <CardContent className="p-3">
                  <div className="text-xs font-medium mb-2 text-slate-700 dark:text-slate-300">Legend</div>
                  <div className="space-y-1.5">
                    {routeColors.slice(0, 5).map((route) => (
                      <div key={route.id} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: route.color }} />
                        <span className="text-xs text-slate-600 dark:text-slate-400">{route.name}</span>
                      </div>
                    ))}
                    {routeColors.length > 5 && (
                      <div className="text-xs text-slate-500 dark:text-slate-500">
                        +{routeColors.length - 5} more routes
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="absolute top-4 left-4 flex gap-2">
            <Badge className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700">
              <MapPin className="h-3 w-3 mr-1 text-indigo-600 dark:text-indigo-400" /> {stops.length} Stops
            </Badge>
            <Badge className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700">
              <Route className="h-3 w-3 mr-1 text-indigo-600 dark:text-indigo-400" /> {routes.length} Routes
            </Badge>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium mb-3 text-slate-800 dark:text-slate-200">Transit Types</h3>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  <Bus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Bus
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-purple-600 dark:hover:text-purple-400"
                >
                  <Train className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  Rail
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  <Subway className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Subway
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-amber-600 dark:hover:text-amber-400"
                >
                  <Tram className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Tram
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium mb-3 text-slate-800 dark:text-slate-200">Network Statistics</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Total Routes:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{routes.length}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Total Stops:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{stops.length}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Total Trips:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">-</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">Service Area:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">-</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 dark:text-slate-400">Route Length:</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">-</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium mb-2 text-slate-800 dark:text-slate-200">Selected Route</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Click on a route in the map to see details
              </p>
              <div className="text-center py-8 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                No route selected
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function NetworkVisualizationLoading() {
  return (
    <div className="grid gap-4">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <Skeleton className="h-10 w-64" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-20" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div
          className="md:col-span-3 bg-white dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 relative shadow-sm"
          style={{ height: "600px" }}
        >
          <Skeleton className="h-full w-full" />
          <div className="absolute top-4 left-4 flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </div>

        <div className="space-y-4">
          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <Skeleton className="h-5 w-32 mb-3" />
              <div className="grid grid-cols-2 gap-2">
                {Array(4)
                  .fill(0)
                  .map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <Skeleton className="h-5 w-40 mb-3" />
              <div className="space-y-2">
                {Array(5)
                  .fill(0)
                  .map((_, i) => (
                    <div key={i} className="flex justify-between items-center py-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-12" />
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
            <CardContent className="p-4">
              <Skeleton className="h-5 w-32 mb-2" />
              <Skeleton className="h-4 w-48 mb-4" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
