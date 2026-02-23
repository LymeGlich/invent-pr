import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

export async function GET() {
  try {
    const categories = await sql`SELECT * FROM categories ORDER BY name`
    return NextResponse.json(categories)
  } catch (error) {
    console.error("Categories GET Error:", error)
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name } = await req.json()
    if (!name) {
      return NextResponse.json({ error: "اسم التصنيف مطلوب" }, { status: 400 })
    }
    const result = await sql`
      INSERT INTO categories (name) VALUES (${name})
      ON CONFLICT (name) DO NOTHING
      RETURNING *
    `
    if (result.length === 0) {
      return NextResponse.json({ error: "التصنيف موجود بالفعل" }, { status: 409 })
    }
    return NextResponse.json(result[0], { status: 201 })
  } catch (error) {
    console.error("Categories POST Error:", error)
    return NextResponse.json({ error: "حدث خطأ في إضافة التصنيف" }, { status: 500 })
  }
}
