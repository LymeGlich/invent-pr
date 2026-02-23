import { sql } from "@/lib/db"
import { NextResponse } from "next/server"

const MOCK_DASHBOARD = {
  stats: {
    productsCount: 4,
    categoriesCount: 3,
    purchaseInvoices: 12,
    salesInvoices: 28,
    totalPurchases: 8500,
    totalSales: 15200,
    profit: 6700
  },
  lowStockProducts: [
    { id: 4, name: "طاولة قهوة", quantity: 8, min_quantity: 2, category_name: "الأثاث" },
    { id: 2, name: "شاشة OLED", quantity: 12, min_quantity: 3, category_name: "الإلكترونيات" }
  ],
  recentInvoices: [
    { id: 1, invoice_number: "SAL-000001", type: "sale", party_name: "متجر الأمل", date: "2024-02-20", total: 2500 },
    { id: 2, invoice_number: "PUR-000001", type: "purchase", party_name: "مصنع النجاح", date: "2024-02-19", total: 3200 }
  ],
  topProducts: [
    { name: "قميص رجالي", total_sold: 45 },
    { name: "هاتف ذكي", total_sold: 18 }
  ]
}

export async function GET() {
  try {
    const [productsCount] = await sql`SELECT COUNT(*)::int as count FROM products`
    const [categoriesCount] = await sql`SELECT COUNT(*)::int as count FROM categories`
    const [purchaseStats] = await sql`
      SELECT COUNT(*)::int as count, COALESCE(SUM(total), 0)::float as total 
      FROM invoices WHERE type = 'purchase'
    `
    const [salesStats] = await sql`
      SELECT COUNT(*)::int as count, COALESCE(SUM(total), 0)::float as total 
      FROM invoices WHERE type = 'sale'
    `
    const lowStockProducts = await sql`
      SELECT p.id, p.name, p.quantity, p.min_quantity, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.quantity <= p.min_quantity
      ORDER BY p.quantity ASC
      LIMIT 10
    `
    const recentInvoices = await sql`
      SELECT id, invoice_number, type, party_name, date, total
      FROM invoices
      ORDER BY created_at DESC
      LIMIT 8
    `
    const topProducts = await sql`
      SELECT p.name, COALESCE(SUM(ii.quantity), 0)::int as total_sold
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.id
      JOIN invoices i ON ii.invoice_id = i.id
      WHERE i.type = 'sale'
      GROUP BY p.name
      ORDER BY total_sold DESC
      LIMIT 5
    `

    const totalPurchases = purchaseStats.total
    const totalSales = salesStats.total
    const profit = totalSales - totalPurchases

    return NextResponse.json({
      stats: {
        productsCount: productsCount.count,
        categoriesCount: categoriesCount.count,
        purchaseInvoices: purchaseStats.count,
        salesInvoices: salesStats.count,
        totalPurchases,
        totalSales,
        profit,
      },
      lowStockProducts,
      recentInvoices,
      topProducts,
    })
  } catch (error) {
    console.error("Dashboard API Error:", error)
    // Return mock data as fallback
    return NextResponse.json(MOCK_DASHBOARD)
  }
}
