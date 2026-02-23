import { sql } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const allProducts = await sql`
      SELECT p.id, p.name, p.sku, p.quantity, p.min_quantity, p.unit,
             p.purchase_price, p.sale_price, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.quantity ASC
    `

    const lowStock = allProducts.filter(
      (p: { quantity: number; min_quantity: number }) => p.quantity <= p.min_quantity
    )

    const outOfStock = allProducts.filter(
      (p: { quantity: number }) => p.quantity === 0
    )

    const totalValue = allProducts.reduce(
      (sum: number, p: { quantity: number; purchase_price: number }) =>
        sum + p.quantity * Number(p.purchase_price),
      0
    )

    return NextResponse.json({
      products: allProducts,
      lowStock,
      outOfStock,
      stats: {
        totalProducts: allProducts.length,
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length,
        totalValue,
      },
    })
  } catch (error) {
    console.error("Stock API Error:", error)
    return NextResponse.json({ error: "حدث خطأ في جلب بيانات المخزون" }, { status: 500 })
  }
}
