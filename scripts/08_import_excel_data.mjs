// Import real ICT equipment inventory + assignment history into Supabase.
//
// Sources (already converted to JSON by scripts/data, see that folder for the originals):
//   - scripts/data/asset-list-2.json  <- "Asset List 2" sheet of "List of ICT Equipment  March 2025.xlsx"
//   - scripts/data/issue-log.json     <- "Issue Excel.xlsx" (equipment issuance log: Name, Date of Issue, Model)
//
// Run with: node scripts/08_import_excel_data.mjs
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.

import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "fs"
import { fileURLToPath } from "url"
import path from "path"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables")
}

// Placeholder domain for staff who only exist as asset-holders in the spreadsheets
// and have never been issued real login credentials. Update via /it/users once known.
const PLACEHOLDER_EMAIL_DOMAIN = process.env.PLACEHOLDER_EMAIL_DOMAIN || "placeholder.trackdesk.local"

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const assetList = JSON.parse(readFileSync(path.join(__dirname, "data", "asset-list-2.json"), "utf-8"))
const issueLog = JSON.parse(readFileSync(path.join(__dirname, "data", "issue-log.json"), "utf-8"))

const DISPOSED_RE = /disposed|lost|scrapped/i

const slugifyEmail = (name) =>
  `${name
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .replace(/\s+/g, ".")}@${PLACEHOLDER_EMAIL_DOMAIN}`

const normalizeModel = (s) =>
  (s || "")
    .toUpperCase()
    .replace(/LATTITUDE/g, "LATITUDE") // common typo in the issue log
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)

async function main() {
  console.log("[import] Loaded", assetList.length, "asset rows and", issueLog.length, "issue-log rows")

  const { data: branches, error: branchError } = await supabase.from("branches").select("*")
  if (branchError) throw branchError
  const hqBranchId = branches.find((b) => b.code === "HQ")?.id
  if (!hqBranchId) throw new Error("No branch with code 'HQ' found. Run scripts/05_add_branches_and_asset_numbers.sql first.")

  // --- Build the asset rows + collect users referenced as current holders ---
  const usersToUpsert = new Map() // name -> { name, email, role, branch_id }
  const assetsToInsert = []

  for (const row of assetList) {
    const rawUser = row["User"]?.trim() || null
    const isDisposed = rawUser ? DISPOSED_RE.test(rawUser) : false
    const holderName = rawUser && !isDisposed ? rawUser : null

    if (holderName) {
      usersToUpsert.set(holderName, {
        name: holderName,
        email: slugifyEmail(holderName),
        role: "employee",
        branch_id: hqBranchId,
      })
    }

    assetsToInsert.push({
      name: `${row["Brand"] || ""} ${row["Model"] || ""}`.trim() || row["Item"] || "Unknown",
      type: row["Item"] || "Unknown",
      brand: row["Brand"] || null,
      model: row["Model"] || null,
      serial_number: row["Serial No"] || null,
      asset_number: row["Asset No."] || null,
      status: isDisposed ? "retired" : holderName ? "assigned" : "available",
      condition: "good",
      branch_id: hqBranchId,
      location: "Headquarters",
      notes: isDisposed
        ? `Marked "${rawUser}" in source inventory.`
        : `Imported from "Asset List 2" (List of ICT Equipment, March 2025).`,
      _holderName: holderName, // resolved to a real id after users are upserted, then stripped
    })
  }

  console.log("[import] Distinct asset holders to upsert as users:", usersToUpsert.size)

  for (const u of usersToUpsert.values()) {
    const { error } = await supabase
      .from("users")
      .upsert(
        { name: u.name, email: u.email, role: u.role, branch_id: u.branch_id, employee_id: u.name.replace(/\s+/g, "_").toLowerCase() },
        { onConflict: "email" },
      )
    if (error) console.error("[import] Error upserting user", u.name, error.message)
  }

  const { data: allUsers, error: usersFetchError } = await supabase.from("users").select("id, name")
  if (usersFetchError) throw usersFetchError
  const userIdByName = new Map(allUsers.map((u) => [u.name.trim().toLowerCase(), u.id]))

  // The source spreadsheet has a handful of duplicate serial numbers (e.g. "Various Serials"
  // used for multiple line items). assets.serial_number is UNIQUE, so suffix repeats rather
  // than dropping the row.
  const serialSeenCount = new Map()
  const finalAssets = assetsToInsert.map(({ _holderName, ...asset }) => {
    let serial_number = asset.serial_number
    if (serial_number) {
      const seen = serialSeenCount.get(serial_number) || 0
      serialSeenCount.set(serial_number, seen + 1)
      if (seen > 0) serial_number = `${serial_number}-${seen + 1}`
    }
    return {
      ...asset,
      serial_number,
      assigned_to: _holderName ? userIdByName.get(_holderName.trim().toLowerCase()) || null : null,
    }
  })

  console.log("[import] Inserting", finalAssets.length, "assets...")
  const insertedAssets = []
  for (const asset of finalAssets) {
    const { data, error } = await supabase.from("assets").insert(asset).select().single()
    if (error) {
      console.error("[import] Error inserting asset", asset.serial_number || asset.name, "-", error.message)
      continue
    }
    insertedAssets.push(data)
  }
  console.log("[import] Inserted", insertedAssets.length, "of", finalAssets.length, "assets")

  // --- Apply assignment history from the issue log: set assigned_date (and assigned_to
  //     if not already set) wherever we can find exactly one unambiguous matching asset. ---
  let matched = 0
  const unmatched = []

  for (const row of issueLog) {
    const name = row["Name"]?.trim()
    const dateOfIssue = row["Date of Issue"]
    const modelTokens = normalizeModel(row["Model"])
    if (!name || !modelTokens.length) continue

    const candidates = insertedAssets.filter((asset) => {
      if (asset.status === "retired") return false
      const haystack = normalizeModel(`${asset.brand || ""} ${asset.model || ""}`)
      return modelTokens.every((t) => haystack.includes(t))
    })

    if (candidates.length !== 1) {
      unmatched.push({ name, model: row["Model"], candidateCount: candidates.length })
      continue
    }

    const asset = candidates[0]
    const updates = {}
    if (!asset.assigned_date) updates.assigned_date = dateOfIssue
    if (!asset.assigned_to) {
      let userId = userIdByName.get(name.trim().toLowerCase())
      if (!userId) {
        const email = slugifyEmail(name)
        const { data: created, error } = await supabase
          .from("users")
          .upsert({ name, email, role: "employee", branch_id: hqBranchId, employee_id: name.replace(/\s+/g, "_").toLowerCase() }, { onConflict: "email" })
          .select()
          .single()
        if (error) {
          console.error("[import] Error creating user from issue log", name, error.message)
          continue
        }
        userId = created.id
        userIdByName.set(name.trim().toLowerCase(), userId)
      }
      updates.assigned_to = userId
      updates.status = "assigned"
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from("assets").update(updates).eq("id", asset.id)
      if (error) {
        console.error("[import] Error updating asset", asset.id, error.message)
        continue
      }
      asset.assigned_date = updates.assigned_date ?? asset.assigned_date
      asset.assigned_to = updates.assigned_to ?? asset.assigned_to
    }
    matched++
  }

  console.log("[import] Issue log: matched", matched, "of", issueLog.length, "rows")
  if (unmatched.length) {
    console.log("[import] Unmatched/ambiguous issue-log rows (resolve manually in /it/assets):")
    for (const u of unmatched) {
      console.log(`  - ${u.name} | "${u.model}" | ${u.candidateCount} candidate asset(s)`)
    }
  }

  console.log("[import] Done.")
}

main().catch((error) => {
  console.error("[import] Fatal error:", error)
  process.exit(1)
})
