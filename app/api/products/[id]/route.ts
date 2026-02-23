import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const { name, sku, category_id, purchase_price, sale_price, quantity, min_quantity, unit, description } = body

    const result = await sql`
      UPDATE products SET
        name = ${name},
        sku = ${sku},
        category_id = ${category_id || null},
        purchase_price = ${purchase_price || 0},
        sale_price = ${sale_price || 0},
        quantity = ${quantity || 0},
        min_quantity = ${min_quantity || 5},
        unit = ${unit || 'قطعة'},
        description = ${description || null},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `
    if (result.length === 0) {
      return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 })
    }
    return NextResponse.json(result[0])
  } catch (error) {
    console.error("Product PUT Error:", error)
    return NextResponse.json({ error: "حدث خطأ في تحديث المنتج" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await sql`DELETE FROM products WHERE id = ${id}`
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Product DELETE Error:", error)
    return NextResponse.json({ error: "حدث خطأ في حذف المنتج" }, { status: 500 })
  }
}
