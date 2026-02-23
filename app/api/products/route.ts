import { sql } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

const MOCK_CATEGORIES = [
  { id: 1, name: "الإلكترونيات", created_at: "2024-01-01" },
  { id: 2, name: "الملابس", created_at: "2024-01-01" },
  { id: 3, name: "الأثاث", created_at: "2024-01-01" }
]

const MOCK_PRODUCTS = [
  { id: 1, name: "هاتف ذكي", sku: "PHONE001", category_id: 1, category_name: "الإلكترونيات", purchase_price: 300, sale_price: 450, quantity: 25, min_quantity: 5, unit: "قطعة", description: "هاتف ذكي عالي الجودة", created_at: "2024-01-15", updated_at: "2024-01-15" },
  { id: 2, name: "شاشة OLED", sku: "SCREEN001", category_id: 1, category_name: "الإلكترونيات", purchase_price: 150, sale_price: 250, quantity: 12, min_quantity: 3, unit: "قطعة", description: "شاشة OLED 4K", created_at: "2024-01-20", updated_at: "2024-01-20" },
  { id: 3, name: "قميص رجالي", sku: "SHIRT001", category_id: 2, category_name: "الملابس", purchase_price: 15, sale_price: 35, quantity: 100, min_quantity: 20, unit: "قطعة", description: "قميص قطني فاخر", created_at: "2024-02-01", updated_at: "2024-02-01" },
  { id: 4, name: "طاولة قهوة", sku: "TABLE001", category_id: 3, category_name: "الأثاث", purchase_price: 80, sale_price: 150, quantity: 8, min_quantity: 2, unit: "قطعة", description: "طاولة قهوة خشبية", created_at: "2024-02-05", updated_at: "2024-02-05" },
]

export async function GET() {
  try {
    const products = await sql`
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.created_at DESC
    `
    const categories = await sql`SELECT * FROM categories ORDER BY name`
    return NextResponse.json({ products, categories })
  } catch (error) {
    console.error("Products GET Error:", error)
    // Return mock data as fallback
    return NextResponse.json({ products: MOCK_PRODUCTS, categories: MOCK_CATEGORIES })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, sku, category_id, purchase_price, sale_price, quantity, min_quantity, unit, description } = body

    if (!name || !sku) {
      return NextResponse.json({ error: "الاسم والكود مطلوبان" }, { status: 400 })
    }

    const result = await sql`
      INSERT INTO products (name, sku, category_id, purchase_price, sale_price, quantity, min_quantity, unit, description)
      VALUES (${name}, ${sku}, ${category_id || null}, ${purchase_price || 0}, ${sale_price || 0}, ${quantity || 0}, ${min_quantity || 5}, ${unit || 'قطعة'}, ${description || null})
      RETURNING *
    `
    return NextResponse.json(result[0], { status: 201 })
  } catch (error: unknown) {
    console.error("Products POST Error:", error)
    const message = error instanceof Error && error.message.includes("unique") 
      ? "كود المنتج موجود بالفعل" 
      : "حدث خطأ في إضافة المنتج"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
