import { sql } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Monthly sales/purchases summary
    const monthlySummary = await sql`
      SELECT 
        TO_CHAR(date, 'YYYY-MM') as month,
        type,
        COUNT(*)::int as invoice_count,
        COALESCE(SUM(total), 0)::float as total_amount
      FROM invoices
      GROUP BY TO_CHAR(date, 'YYYY-MM'), type
      ORDER BY month DESC
    `

    // Category sales breakdown
    const categorySales = await sql`
      SELECT 
        c.name as category_name,
        COALESCE(SUM(ii.total), 0)::float as total_sales,
        COALESCE(SUM(ii.quantity), 0)::int as total_quantity
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      JOIN products p ON ii.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE i.type = 'sale'
      GROUP BY c.name
      ORDER BY total_sales DESC
    `

    // Top selling products
    const topSellingProducts = await sql`
      SELECT 
        p.name,
        p.sku,
        COALESCE(SUM(ii.quantity), 0)::int as total_sold,
        COALESCE(SUM(ii.total), 0)::float as total_revenue,
        p.sale_price::float as unit_price
      FROM invoice_items ii
      JOIN invoices i ON ii.invoice_id = i.id
      JOIN products p ON ii.product_id = p.id
      WHERE i.type = 'sale'
      GROUP BY p.id, p.name, p.sku, p.sale_price
      ORDER BY total_sold DESC
      LIMIT 10
    `

    // Profit analysis by product
    const profitByProduct = await sql`
      SELECT 
        p.name,
        p.sku,
        p.purchase_price::float as cost,
        p.sale_price::float as price,
        (p.sale_price - p.purchase_price)::float as profit_per_unit,
        CASE WHEN p.purchase_price > 0 
          THEN ROUND(((p.sale_price - p.purchase_price) / p.purchase_price * 100)::numeric, 1)::float 
          ELSE 0 
        END as profit_margin,
        COALESCE(sold.total_sold, 0)::int as total_sold,
        COALESCE(sold.total_sold * (p.sale_price - p.purchase_price), 0)::float as total_profit
      FROM products p
      LEFT JOIN (
        SELECT ii.product_id, SUM(ii.quantity)::int as total_sold
        FROM invoice_items ii
        JOIN invoices i ON ii.invoice_id = i.id
        WHERE i.type = 'sale'
        GROUP BY ii.product_id
      ) sold ON p.id = sold.product_id
      ORDER BY total_profit DESC
    `

    // Overall totals
    const [purchaseTotal] = await sql`
      SELECT COALESCE(SUM(total), 0)::float as total FROM invoices WHERE type = 'purchase'
    `
    const [saleTotal] = await sql`
      SELECT COALESCE(SUM(total), 0)::float as total FROM invoices WHERE type = 'sale'
    `

    // Monthly chart data
    const months = [...new Set(monthlySummary.map((r: { month: string }) => r.month))].sort()
    const chartData = months.map((month) => {
      const purchases = monthlySummary.find(
        (r: { month: string; type: string }) => r.month === month && r.type === "purchase"
      )
      const sales = monthlySummary.find(
        (r: { month: string; type: string }) => r.month === month && r.type === "sale"
      )
      return {
        month,
        purchases: purchases?.total_amount || 0,
        sales: sales?.total_amount || 0,
        profit: (sales?.total_amount || 0) - (purchases?.total_amount || 0),
      }
    })

    return NextResponse.json({
      chartData,
      categorySales,
      topSellingProducts,
      profitByProduct,
      totals: {
        totalPurchases: purchaseTotal.total,
        totalSales: saleTotal.total,
        totalProfit: saleTotal.total - purchaseTotal.total,
      },
    })
  } catch (error) {
    console.error("Reports API Error:", error)
    return NextResponse.json({ error: "حدث خطأ في جلب التقارير" }, { status: 500 })
  }
}
