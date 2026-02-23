"use client"

import useSWR from "swr"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  AlertTriangle,
  PackageX,
  Package,
  DollarSign,
} from "lucide-react"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
  }).format(amount)
}

interface Product {
  id: number
  name: string
  sku: string
  category_name: string | null
  purchase_price: number
  sale_price: number
  quantity: number
  min_quantity: number
  unit: string
}

export default function StockPage() {
  const { data, isLoading } = useSWR("/api/stock", fetcher)

  const allProducts: Product[] = data?.allProducts || []
  const lowStock: Product[] = data?.lowStock || []

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-balance">المخزون والتنبيهات</h2>
          <p className="text-muted-foreground text-sm mt-1">
            مراقبة حالة المخزون وتنبيهات النقص
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <div className="h-16 animate-pulse bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">إجمالي المنتجات</p>
                      <p className="text-2xl font-bold">{data?.totalProducts || 0}</p>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary">
                      <Package className="w-5 h-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">قيمة المخزون</p>
                      <p className="text-2xl font-bold">{formatCurrency(data?.totalValue || 0)}</p>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-success/10 text-success">
                      <DollarSign className="w-5 h-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">مخزون منخفض</p>
                      <p className="text-2xl font-bold text-warning-foreground">
                        {data?.lowStockCount || 0}
                      </p>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-warning/10 text-warning-foreground">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">نفاد المخزون</p>
                      <p className="text-2xl font-bold text-destructive">
                        {data?.outOfStockCount || 0}
                      </p>
                    </div>
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-destructive/10 text-destructive">
                      <PackageX className="w-5 h-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Low Stock Alerts */}
            {lowStock.length > 0 && (
              <Card className="border-destructive/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    تنبيهات نقص المخزون ({lowStock.length} منتج)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {lowStock.map((p) => {
                      const percentage = p.min_quantity > 0
                        ? Math.min((p.quantity / p.min_quantity) * 100, 100)
                        : 0
                      return (
                        <div key={p.id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div>
                                <p className="text-sm font-medium">{p.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {p.category_name} - {p.sku}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={p.quantity === 0 ? "destructive" : "secondary"}
                                className={
                                  p.quantity === 0
                                    ? "bg-destructive/10 text-destructive"
                                    : "bg-warning/10 text-warning-foreground"
                                }
                              >
                                {p.quantity === 0
                                  ? "نفاد تام"
                                  : `${p.quantity} من ${p.min_quantity}`}
                              </Badge>
                            </div>
                          </div>
                          <Progress
                            value={percentage}
                            className="h-2"
                          />
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* All Products Stock Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Package className="w-4 h-4 text-primary" />
                  حالة مخزون جميع المنتجات
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">الكود</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">المنتج</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">التصنيف</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">الكمية</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">الحد الأدنى</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">الحالة</th>
                        <th className="text-start py-3 px-2 font-medium text-muted-foreground">القيمة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allProducts.map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                        >
                          <td className="py-3 px-2 font-mono text-xs">{p.sku}</td>
                          <td className="py-3 px-2 font-medium">{p.name}</td>
                          <td className="py-3 px-2">{p.category_name || "-"}</td>
                          <td className="py-3 px-2">
                            {p.quantity} {p.unit}
                          </td>
                          <td className="py-3 px-2 text-muted-foreground">{p.min_quantity}</td>
                          <td className="py-3 px-2">
                            {p.quantity === 0 ? (
                              <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20" variant="secondary">
                                نفاد
                              </Badge>
                            ) : p.quantity <= p.min_quantity ? (
                              <Badge className="bg-warning/10 text-warning-foreground hover:bg-warning/20" variant="secondary">
                                منخفض
                              </Badge>
                            ) : (
                              <Badge className="bg-success/10 text-success hover:bg-success/20" variant="secondary">
                                متوفر
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-2 font-medium">
                            {formatCurrency(p.quantity * Number(p.purchase_price))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}
