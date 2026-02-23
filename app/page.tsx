"use client"

import useSWR from "swr"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Package,
  ShoppingCart,
  Receipt,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  DollarSign,
  Layers,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
  }).format(amount)
}

function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  trend,
}: {
  title: string
  value: string
  icon: React.ElementType
  subtitle?: string
  trend?: "up" | "down" | "neutral"
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-lg ${
              trend === "up"
                ? "bg-success/10 text-success"
                : trend === "down"
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { data, isLoading } = useSWR("/api/dashboard", fetcher)

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-balance">لوحة التحكم</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <div className="h-20 animate-pulse bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const stats = data?.stats
  const lowStock = data?.lowStockProducts || []
  const recentInvoices = data?.recentInvoices || []
  const topProducts = data?.topProducts || []

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-balance">لوحة التحكم</h2>
          <p className="text-muted-foreground text-sm mt-1">
            نظرة عامة على حالة المخزون والمبيعات
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="إجمالي المنتجات"
            value={stats?.productsCount?.toString() || "0"}
            icon={Package}
            subtitle={`${stats?.categoriesCount || 0} تصنيف`}
          />
          <StatCard
            title="إجمالي المشتريات"
            value={formatCurrency(stats?.totalPurchases || 0)}
            icon={ShoppingCart}
            subtitle={`${stats?.purchaseInvoices || 0} فاتورة`}
            trend="down"
          />
          <StatCard
            title="إجمالي المبيعات"
            value={formatCurrency(stats?.totalSales || 0)}
            icon={Receipt}
            subtitle={`${stats?.salesInvoices || 0} فاتورة`}
            trend="up"
          />
          <StatCard
            title="صافي الربح"
            value={formatCurrency(stats?.profit || 0)}
            icon={stats?.profit >= 0 ? TrendingUp : TrendingDown}
            subtitle={stats?.profit >= 0 ? "ربح" : "خسارة"}
            trend={stats?.profit >= 0 ? "up" : "down"}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Top Selling Products Chart */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                أكثر المنتجات مبيعاً
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topProducts.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={topProducts} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={120}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value} قطعة`, "الكمية المباعة"]}
                      contentStyle={{
                        borderRadius: "8px",
                        border: "1px solid var(--border)",
                        direction: "rtl",
                      }}
                    />
                    <Bar
                      dataKey="total_sold"
                      fill="var(--color-primary)"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-60 text-muted-foreground text-sm">
                  لا توجد بيانات مبيعات حتى الآن
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low Stock Alerts */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                تنبيهات نقص المخزون
              </CardTitle>
            </CardHeader>
            <CardContent>
              {lowStock.length > 0 ? (
                <div className="space-y-3">
                  {lowStock.map((item: { id: number; name: string; quantity: number; min_quantity: number; category_name: string }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2 border-b border-border last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.category_name}
                        </p>
                      </div>
                      <Badge
                        variant={item.quantity === 0 ? "destructive" : "secondary"}
                        className={
                          item.quantity === 0
                            ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                            : "bg-warning/10 text-warning-foreground hover:bg-warning/20"
                        }
                      >
                        {item.quantity} / {item.min_quantity}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-60 text-success">
                  <Package className="w-8 h-8 mb-2" />
                  <p className="text-sm font-medium">المخزون جيد</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Invoices */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              آخر الفواتير
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                      رقم الفاتورة
                    </th>
                    <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                      النوع
                    </th>
                    <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                      الطرف
                    </th>
                    <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                      التاريخ
                    </th>
                    <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                      المبلغ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentInvoices.map((inv: { id: number; invoice_number: string; type: string; party_name: string; date: string; total: number }) => (
                    <tr
                      key={inv.id}
                      className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                    >
                      <td className="py-3 px-2 font-mono text-xs">
                        {inv.invoice_number}
                      </td>
                      <td className="py-3 px-2">
                        <Badge
                          variant="secondary"
                          className={
                            inv.type === "purchase"
                              ? "bg-chart-1/10 text-chart-1 hover:bg-chart-1/20"
                              : "bg-success/10 text-success hover:bg-success/20"
                          }
                        >
                          {inv.type === "purchase" ? "شراء" : "بيع"}
                        </Badge>
                      </td>
                      <td className="py-3 px-2">{inv.party_name}</td>
                      <td className="py-3 px-2 text-muted-foreground">
                        {new Date(inv.date).toLocaleDateString("ar-EG")}
                      </td>
                      <td className="py-3 px-2 font-semibold">
                        {formatCurrency(inv.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
