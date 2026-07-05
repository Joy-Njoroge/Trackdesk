// Import the remaining sheets of "List of ICT Equipment  March 2025.xlsx"
// (cost/purchase-date/book-value enrichment + Karimenu/Kigoro branch equipment),
// then re-attempt matching "Issue Excel.xlsx" against the now-larger, richer
// asset set (some of the new rows carry an explicit holder name, which also
// lets us disambiguate previously-ambiguous issue-log rows by holder name,
// not just by model).
//
// Run with: node scripts/12_import_remaining_sheets.mjs
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
// Requires scripts/11_add_cost_columns.sql to have been run first.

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
const PLACEHOLDER_EMAIL_DOMAIN = process.env.PLACEHOLDER_EMAIL_DOMAIN || "placeholder.trackdesk.local"
const supabase = createClient(supabaseUrl, supabaseServiceKey)

const loadJson = (name) => JSON.parse(readFileSync(path.join(__dirname, "data", name), "utf-8"))

const ictMarch2025 = loadJson("ict-equipment-march-2025.json")
const ictEquipment = loadJson("ict-equipment.json")
const karimenu = loadJson("karimenu-equipment.json")
const kigoro = loadJson("kigoro-equipment.json")
const issueLog = loadJson("issue-log.json")

const DISPOSED_RE = /disposed|lost|scrapped|obsolete/i
const norm = (s) => (s || "").toString().trim().toUpperCase()

const slugifyEmail = (name) =>
  `${name
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .replace(/\s+/g, ".")}@${PLACEHOLDER_EMAIL_DOMAIN}`

const normalizeModel = (s) =>
  (s || "")
    .toUpperCase()
    .replace(/LATTITUDE/g, "LATITUDE")
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)

function parseNumeric(value) {
  if (value == null) return null
  if (typeof value === "number") return value
  const cleaned = String(value).replace(/[,\s]/g, "")
  if (!cleaned || Number.isNaN(Number(cleaned))) return null
  return Number(cleaned)
}

const nameTokens = (s) => new Set(normalizeModel(s))
const isSubset = (a, b) => [...a].every((t) => b.has(t))
const namesLooselyMatch = (a, b) => {
  const ta = nameTokens(a)
  const tb = nameTokens(b)
  return ta.size > 0 && tb.size > 0 && (isSubset(ta, tb) || isSubset(tb, ta))
}

function parseDate(value) {
  if (value == null) return null
  if (typeof value === "number") {
    if (value >= 1900 && value <= 2100) return `${value}-01-01`
    return null
  }
  const s = String(value).trim()
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m) {
    let [, a, b, year] = m
    a = parseInt(a, 10)
    b = parseInt(b, 10)
    let day, month
    if (a > 12) {
      day = a
      month = b
    } else if (b > 12) {
      month = a
      day = b
    } else {
      day = a // ambiguous D/M vs M/D: default to Kenyan DD/MM/YYYY convention
      month = b
    }
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  }
  return null
}

async function main() {
  const { data: branches, error: branchError } = await supabase.from("branches").select("*")
  if (branchError) throw branchError
  const branchId = {
    HQ: branches.find((b) => b.code === "HQ")?.id,
    KAR: branches.find((b) => b.code === "KAR")?.id,
    KIG: branches.find((b) => b.code === "KIG")?.id,
  }
  const branchLocation = { HQ: "Headquarters", KAR: "Karimenu Branch", KIG: "Kigoro Branch" }
  if (!branchId.HQ || !branchId.KAR || !branchId.KIG) throw new Error("Missing HQ/KAR/KIG branch rows.")

  const { data: existingAssets, error: assetsError } = await supabase.from("assets").select("*")
  if (assetsError) throw assetsError
  const { data: existingUsers, error: usersError } = await supabase.from("users").select("id, name")
  if (usersError) throw usersError

  const serialMap = new Map() // literal serial_number -> asset row (mutated in place as we go)
  const usedSerialNumbers = new Set()
  // Rows with no serial number have no natural dedup key, so re-running this
  // script would otherwise re-insert them every time. Dedup those by name+type+branch instead.
  const noSerialKeys = new Set()
  const noSerialKey = (name, type, branchId) => `${name}|${type}|${branchId}`
  for (const a of existingAssets) {
    if (a.serial_number) {
      serialMap.set(a.serial_number, a)
      usedSerialNumbers.add(a.serial_number)
    } else {
      noSerialKeys.add(noSerialKey(a.name, a.type, a.branch_id))
    }
  }
  const allAssets = [...existingAssets]

  const userIdByName = new Map(existingUsers.map((u) => [u.name.trim().toLowerCase(), u.id]))
  const userNameById = new Map(existingUsers.map((u) => [u.id, u.name]))

  async function getOrCreateUser(rawName, forBranchId) {
    const key = rawName.trim().toLowerCase()
    if (userIdByName.has(key)) return userIdByName.get(key)
    const email = slugifyEmail(rawName)
    const { data, error } = await supabase
      .from("users")
      .upsert(
        {
          name: rawName.trim(),
          email,
          role: "employee",
          branch_id: forBranchId,
          employee_id: rawName.trim().replace(/\s+/g, "_").toLowerCase(),
        },
        { onConflict: "email" },
      )
      .select()
      .single()
    if (error) {
      console.error("[import] Error creating user", rawName, error.message)
      return null
    }
    userIdByName.set(key, data.id)
    userNameById.set(data.id, data.name)
    return data.id
  }

  function uniqueSerial(raw) {
    if (!raw) return null
    if (!usedSerialNumbers.has(raw)) {
      usedSerialNumbers.add(raw)
      return raw
    }
    let i = 2
    while (usedSerialNumbers.has(`${raw}-${i}`)) i++
    const candidate = `${raw}-${i}`
    usedSerialNumbers.add(candidate)
    return candidate
  }

  async function mergeSheet(label, rows, opts) {
    const { brandKey, modelKey, itemKey, dateKey, costKey, bookValueKey, userKey, branch } = opts
    const targetBranchId = branchId[branch]
    let updated = 0
    let inserted = 0

    for (const row of rows) {
      const rawSerial = row["Serial No"]?.toString().trim() || null
      const existing = rawSerial ? serialMap.get(rawSerial) : null
      const holderName = userKey ? row[userKey]?.toString().trim() || null : null
      const isDisposed = holderName ? DISPOSED_RE.test(holderName) : false

      const cost = costKey ? parseNumeric(row[costKey]) : null
      const bookValue = bookValueKey ? parseNumeric(row[bookValueKey]) : null
      const purchaseDate = dateKey ? parseDate(row[dateKey]) : null

      if (existing) {
        const updates = {}
        if (branch !== "HQ" && existing.branch_id !== targetBranchId) {
          updates.branch_id = targetBranchId
          updates.location = branchLocation[branch]
        }
        if (cost != null && existing.cost == null) updates.cost = cost
        if (bookValue != null && existing.book_value == null) updates.book_value = bookValue
        if (purchaseDate && !existing.purchase_date) updates.purchase_date = purchaseDate
        if (holderName && !isDisposed && !existing.assigned_to) {
          const uid = await getOrCreateUser(holderName, targetBranchId)
          if (uid) {
            updates.assigned_to = uid
            updates.status = "assigned"
          }
        }

        if (Object.keys(updates).length > 0) {
          const { error } = await supabase.from("assets").update(updates).eq("id", existing.id)
          if (error) {
            console.error(`[import][${label}] Error updating asset`, existing.id, error.message)
            continue
          }
          Object.assign(existing, updates)
          updated++
        }
      } else {
        const name = `${row[brandKey] || ""} ${row[modelKey] || ""}`.trim() || row[itemKey] || "Unknown"
        const type = row[itemKey] || "Unknown"

        if (!rawSerial) {
          const key = noSerialKey(name, type, targetBranchId)
          if (noSerialKeys.has(key)) continue // already have an equivalent serial-less row
          noSerialKeys.add(key)
        }

        let assignedTo = null
        let status = isDisposed ? "retired" : "available"
        if (holderName && !isDisposed) {
          assignedTo = await getOrCreateUser(holderName, targetBranchId)
          if (assignedTo) status = "assigned"
        }

        const payload = {
          name,
          type,
          brand: row[brandKey] || null,
          model: row[modelKey] || null,
          serial_number: uniqueSerial(rawSerial),
          status,
          condition: "good",
          branch_id: targetBranchId,
          location: branchLocation[branch],
          cost: cost ?? null,
          book_value: bookValue ?? null,
          purchase_date: purchaseDate,
          assigned_to: assignedTo,
          notes: isDisposed ? `Marked "${holderName}" in source inventory.` : `Imported from "${label}" sheet.`,
        }

        const { data, error } = await supabase.from("assets").insert(payload).select().single()
        if (error) {
          console.error(`[import][${label}] Error inserting asset`, payload.serial_number || payload.name, "-", error.message)
          continue
        }
        if (data.serial_number) serialMap.set(data.serial_number, data)
        allAssets.push(data)
        inserted++
      }
    }

    console.log(`[import] ${label}: updated ${updated}, inserted ${inserted} (of ${rows.length} rows)`)
  }

  await mergeSheet("ICT EQUIPMENT AS AT MARCH 2025", ictMarch2025, {
    brandKey: "Brand",
    modelKey: "Model",
    itemKey: "Item",
    dateKey: "Date of Purchase",
    costKey: "Cost",
    bookValueKey: "Current Book Value (2021)",
    userKey: "col9",
    branch: "HQ",
  })

  await mergeSheet("ICT Equipment", ictEquipment, {
    brandKey: "Brand",
    modelKey: "Model",
    itemKey: "Item",
    dateKey: "Date of Purchase",
    costKey: "Cost",
    bookValueKey: "Current Book Value (2021)",
    userKey: "col9",
    branch: "HQ",
  })

  await mergeSheet("KARIMENU II EQUIPMENT", karimenu, {
    brandKey: "Brand/Make",
    modelKey: "Model",
    itemKey: "Item",
    dateKey: "Date of Purchase",
    costKey: "Cost",
    bookValueKey: "Current Book Value (2021)",
    userKey: null,
    branch: "KAR",
  })

  await mergeSheet("KIGORO EQUIPMENT", kigoro, {
    brandKey: "Brand",
    modelKey: "Model",
    itemKey: "Item",
    dateKey: null,
    costKey: null,
    bookValueKey: null,
    userKey: null,
    branch: "KIG",
  })

  console.log(`[import] Total assets now: ${allAssets.length}`)

  // --- Re-attempt issue-log matching against the larger, richer asset set ---
  let matched = 0
  const unmatched = []

  for (const row of issueLog) {
    const name = row["Name"]?.trim()
    const dateOfIssue = row["Date of Issue"]
    const modelTokens = normalizeModel(row["Model"])
    if (!name || !modelTokens.length) continue

    let candidates = allAssets.filter((asset) => {
      if (asset.status === "retired") return false
      const haystack = normalizeModel(`${asset.brand || ""} ${asset.model || ""}`)
      return modelTokens.every((t) => haystack.includes(t))
    })

    if (candidates.length > 1) {
      const nameMatches = candidates.filter((asset) => {
        if (!asset.assigned_to) return false
        const holderName = userNameById.get(asset.assigned_to)
        return holderName && namesLooselyMatch(holderName, name)
      })
      if (nameMatches.length === 1) candidates = nameMatches
    }

    if (candidates.length !== 1) {
      unmatched.push({ name, model: row["Model"], candidateCount: candidates.length })
      continue
    }

    const asset = candidates[0]
    const updates = {}
    if (!asset.assigned_date) updates.assigned_date = dateOfIssue
    if (!asset.assigned_to) {
      const userId = await getOrCreateUser(name, branchId.HQ)
      if (userId) {
        updates.assigned_to = userId
        updates.status = "assigned"
      }
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from("assets").update(updates).eq("id", asset.id)
      if (error) {
        console.error("[import] Error updating asset from issue log", asset.id, error.message)
        continue
      }
      Object.assign(asset, updates)
    }
    matched++
  }

  console.log("[import] Issue log: matched", matched, "of", issueLog.length, "rows")
  if (unmatched.length) {
    console.log("[import] Still unmatched/ambiguous issue-log rows (resolve manually in /it/assets):")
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
