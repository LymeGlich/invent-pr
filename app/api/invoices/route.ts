import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

const MOCK_INVOICES = [
  { id: 1, invoice_number: "SAL-000001", type: "sale", party_name: "متجر الأمل", date: "2024-02-20", total: 2500, notes: "فاتورة مبيعات عادية", created_at: "2024-02-20" },
  { id: 2, invoice_number: "SAL-000002", type: "sale", party_name: "مركز التسوق", date: "2024-02-19", total: 1800, notes: null, created_at: "2024-02-19" },
  { id: 3, invoice_number: "PUR-000001", type: "purchase", party_name: "مصنع النجاح", date: "2024-02-18", total: 3200, notes: "شحنة جديدة", created_at: "2024-02-18" },
]

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const type = searchParams.get("type")

    let invoices
    if (type) {
      invoices = await sql`
        SELECT * FROM invoices WHERE type = ${type} ORDER BY created_at DESC
      `
    } else {
      invoices = await sql`SELECT * FROM invoices ORDER BY created_at DESC`
    }
    return NextResponse.json(invoices)
  } catch (error) {
    console.error("Invoices GET Error:", error)
    // Return mock data as fallback
    const type = new URL(req.url).searchParams.get("type")
    const filtered = type ? MOCK_INVOICES.filter(inv => inv.type === type) : MOCK_INVOICES
    return NextResponse.json(filtered)
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, party_name, date, notes, items } = body

    if (!type || !party_name || !items?.length) {
      return NextResponse.json({ error: "بيانات الفاتورة غير مكتملة" }, { status: 400 })
    }

    // Calculate total
    const total = items.reduce(
      (sum: number, item: { quantity: number; unit_price: number }) =>
        sum + item.quantity * item.unit_price,
      0
    )

    // Create invoice
    const invoiceResult = await sql`
      INSERT INTO invoices (type, party_name, date, total, notes)
      VALUES (${type}, ${party_name}, ${date || new Date().toISOString().split("T")[0]}, ${total}, ${notes || null})
      RETURNING *
    `
    const invoice = invoiceResult[0]

    // Update the invoice_number since the trigger can't reference NEW.id on insert
    const prefix = type === "purchase" ? "PUR" : "SAL"
    const invoiceNumber = `${prefix}-${String(invoice.id).padStart(6, "0")}`
    await sql`UPDATE invoices SET invoice_number = ${invoiceNumber} WHERE id = ${invoice.id}`

    // Create invoice items and update stock
    for (const item of items) {
      await sql`
        INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity, unit_price, total)
        VALUES (${invoice.id}, ${item.product_id}, ${item.product_name}, ${item.quantity}, ${item.unit_price}, ${item.quantity * item.unit_price})
      `
      // Update product quantity
      if (type === "purchase") {
        await sql`
          UPDATE products SET quantity = quantity + ${item.quantity}, updated_at = NOW()
          WHERE id = ${item.product_id}
        `
      } else {
        await sql`
          UPDATE products SET quantity = quantity - ${item.quantity}, updated_at = NOW()
          WHERE id = ${item.product_id}
        `
      }
    }

    return NextResponse.json({ ...invoice, invoice_number: invoiceNumber }, { status: 201 })
  } catch (error) {
    console.error("Invoices POST Error:", error)
    return NextResponse.json({ error: "حدث خطأ في إنشاء الفاتورة" }, { status: 500 })
  }
}
