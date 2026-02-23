import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const invoiceResult = await sql`SELECT * FROM invoices WHERE id = ${id}`
    if (invoiceResult.length === 0) {
      return NextResponse.json({ error: "الفاتورة غير موجودة" }, { status: 404 })
    }
    const items = await sql`
      SELECT ii.*, p.sku, p.unit 
      FROM invoice_items ii
      LEFT JOIN products p ON ii.product_id = p.id
      WHERE ii.invoice_id = ${id}
    `
    return NextResponse.json({ ...invoiceResult[0], items })
  } catch (error) {
    console.error("Invoice GET Error:", error)
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    // First reverse stock changes
    const invoice = await sql`SELECT type FROM invoices WHERE id = ${id}`
    if (invoice.length === 0) {
      return NextResponse.json({ error: "الفاتورة غير موجودة" }, { status: 404 })
    }
    const items = await sql`SELECT * FROM invoice_items WHERE invoice_id = ${id}`
    for (const item of items) {
      if (item.product_id) {
        if (invoice[0].type === "purchase") {
          await sql`UPDATE products SET quantity = quantity - ${item.quantity} WHERE id = ${item.product_id}`
        } else {
          await sql`UPDATE products SET quantity = quantity + ${item.quantity} WHERE id = ${item.product_id}`
        }
      }
    }
    await sql`DELETE FROM invoices WHERE id = ${id}`
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Invoice DELETE Error:", error)
    return NextResponse.json({ error: "حدث خطأ في حذف الفاتورة" }, { status: 500 })
  }
}
