// Import ICT equipment data from CSV into Supabase
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables")
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const csvUrl =
  "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/List%20of%20ICT%20Equipment%20%20March%202025-bfA6klbStOJXyCo3MMtNxvzzbOijgp.csv"

async function importCsvAssets() {
  try {
    console.log("[v0] Starting CSV import process...")

    // Fetch CSV data
    const response = await fetch(csvUrl)
    const csvText = await response.text()

    // Parse CSV
    const lines = csvText.split("\n")
    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""))

    console.log("[v0] Headers:", headers)

    // Get branches for mapping
    const { data: branches, error: branchError } = await supabase.from("branches").select("*")

    if (branchError) {
      console.error("[v0] Error fetching branches:", branchError)
      return
    }

    console.log("[v0] Available branches:", branches)

    // Create branch mapping
    const branchMap = {
      headquarters: branches.find((b) => b.code === "HQ")?.id,
      karimenu: branches.find((b) => b.code === "KAR")?.id,
      kigoro: branches.find((b) => b.code === "KIG")?.id,
    }

    // Parse all rows
    const assets = []
    const users = new Map() // Track users to create them

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue

      const values = line.split(",").map((v) => v.trim().replace(/"/g, ""))
      const row = {}
      headers.forEach((header, index) => {
        row[header] = values[index] || ""
      })

      // Skip empty rows
      if (!row.Item) continue

      // Determine branch based on user or other indicators
      let branchId = branchMap.headquarters // default
      const userLower = (row.User || "").toLowerCase()
      if (userLower.includes("karimenu")) {
        branchId = branchMap.karimenu
      } else if (userLower.includes("kigoro")) {
        branchId = branchMap.kigoro
      }

      // Track users for creation
      if (row.User && row.User !== "Lost" && row.User.trim()) {
        users.set(row.User, {
          name: row.User,
          email: `${row.User.toLowerCase().replace(/\s+/g, ".")}@company.com`,
          branch_id: branchId,
        })
      }

      // Determine asset status
      let status = "available"
      let assignedTo = null
      if (row.User && row.User !== "Lost" && row.User.trim()) {
        status = "assigned"
        assignedTo = row.User // We'll map this to user ID later
      }

      // Create asset object
      const asset = {
        name: `${row.Brand || ""} ${row.Model || ""} ${row.Item || ""}`.trim(),
        type: row.Item || "Unknown",
        model: row.Model || null,
        brand: row.Brand || null,
        serial_number: row["Serial No"] || null,
        asset_number: row["Asset No."] || null,
        status: status,
        condition: "good", // default
        branch_id: branchId,
        assigned_to_name: assignedTo, // temporary field
        location: `${branches.find((b) => b.id === branchId)?.name || "Unknown"}`,
        notes: `Imported from CSV on ${new Date().toISOString()}`,
      }

      assets.push(asset)
    }

    console.log("[v0] Parsed assets:", assets.length)
    console.log("[v0] Unique users found:", users.size)

    // First, create users
    const userArray = Array.from(users.values())
    console.log("[v0] Creating users...")

    for (const user of userArray) {
      const { error } = await supabase.from("users").upsert(
        {
          name: user.name,
          email: user.email,
          role: "employee",
          branch_id: user.branch_id,
          employee_id: user.name.replace(/\s+/g, "_").toLowerCase(),
        },
        {
          onConflict: "email",
        },
      )

      if (error && !error.message.includes("duplicate")) {
        console.error("[v0] Error creating user:", user.name, error)
      }
    }

    // Get created users for ID mapping
    const { data: createdUsers } = await supabase.from("users").select("id, name, email")

    const userNameToId = new Map()
    createdUsers?.forEach((user) => {
      userNameToId.set(user.name, user.id)
    })

    // Now create assets with proper user IDs
    console.log("[v0] Creating assets...")
    const assetsToInsert = assets.map((asset) => {
      const { assigned_to_name, ...assetData } = asset
      return {
        ...assetData,
        assigned_to: assigned_to_name ? userNameToId.get(assigned_to_name) : null,
      }
    })

    // Insert assets in batches
    const batchSize = 50
    for (let i = 0; i < assetsToInsert.length; i += batchSize) {
      const batch = assetsToInsert.slice(i, i + batchSize)
      const { error } = await supabase.from("assets").insert(batch)

      if (error) {
        console.error("[v0] Error inserting batch:", error)
      } else {
        console.log("[v0] Inserted batch:", i / batchSize + 1)
      }
    }

    console.log("[v0] Import completed successfully!")
    console.log("[v0] Total assets imported:", assetsToInsert.length)
    console.log("[v0] Total users created:", userArray.length)

    // Summary by branch
    const branchSummary = {}
    assetsToInsert.forEach((asset) => {
      const branchName = branches.find((b) => b.id === asset.branch_id)?.name || "Unknown"
      branchSummary[branchName] = (branchSummary[branchName] || 0) + 1
    })

    console.log("[v0] Assets by branch:", branchSummary)
  } catch (error) {
    console.error("[v0] Import failed:", error)
  }
}

// Run the import
importCsvAssets()
