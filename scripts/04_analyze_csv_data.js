// Script to fetch and analyze the ICT equipment CSV data
const csvUrl =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/List%20of%20ICT%20Equipment%20%20March%202025-bfA6klbStOJXyCo3MMtNxvzzbOijgp.csv"

async function analyzeCsvData() {
  try {
    console.log("[v0] Fetching CSV data...")
    const response = await fetch(csvUrl)
    const csvText = await response.text()

    console.log("[v0] CSV data fetched successfully")
    console.log("[v0] First 500 characters:", csvText.substring(0, 500))

    // Parse CSV manually (simple approach)
    const lines = csvText.split("\n")
    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""))

    console.log("[v0] Headers found:", headers)
    console.log("[v0] Total rows:", lines.length - 1)

    // Analyze first few rows to understand data structure
    const sampleRows = lines.slice(1, 6).map((line) => {
      const values = line.split(",").map((v) => v.trim().replace(/"/g, ""))
      const row = {}
      headers.forEach((header, index) => {
        row[header] = values[index] || ""
      })
      return row
    })

    console.log("[v0] Sample rows:", JSON.stringify(sampleRows, null, 2))

    // Look for location patterns in the data
    const allRows = lines
      .slice(1)
      .map((line) => {
        const values = line.split(",").map((v) => v.trim().replace(/"/g, ""))
        const row = {}
        headers.forEach((header, index) => {
          row[header] = values[index] || ""
        })
        return row
      })
      .filter((row) => row.Item) // Filter out empty rows

    // Analyze locations mentioned in User field or other fields
    const locations = new Set()
    const users = new Set()
    const items = new Set()
    const brands = new Set()

    allRows.forEach((row) => {
      if (row.User) {
        users.add(row.User)
        // Check if location is mentioned in user field
        const userLower = row.User.toLowerCase()
        if (userLower.includes("karimenu")) locations.add("Karimenu")
        if (userLower.includes("kigoro")) locations.add("Kigoro")
        if (userLower.includes("headquarter") || userLower.includes("hq")) locations.add("Headquarters")
      }
      if (row.Item) items.add(row.Item)
      if (row.Brand) brands.add(row.Brand)
    })

    console.log("[v0] Unique locations found:", Array.from(locations))
    console.log("[v0] Unique items:", Array.from(items).slice(0, 10))
    console.log("[v0] Unique brands:", Array.from(brands))
    console.log("[v0] Total unique users:", users.size)
    console.log("[v0] Total assets:", allRows.length)

    return {
      headers,
      totalRows: allRows.length,
      locations: Array.from(locations),
      items: Array.from(items),
      brands: Array.from(brands),
      sampleData: allRows.slice(0, 5),
    }
  } catch (error) {
    console.error("[v0] Error analyzing CSV:", error)
    throw error
  }
}

// Run the analysis
analyzeCsvData()
  .then((result) => {
    console.log("[v0] Analysis complete:", result)
  })
  .catch((error) => {
    console.error("[v0] Analysis failed:", error)
  })
