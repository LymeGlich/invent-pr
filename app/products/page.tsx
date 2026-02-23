"use client"

import { useState } from "react"
import useSWR from "swr"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProductFormDialog } from "@/components/product-form-dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Plus, Search, Pencil, Trash2, Package } from "lucide-react"
import { toast } from "sonner"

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
  category_id: number | null
  category_name: string | null
  purchase_price: number
  sale_price: number
  quantity: number
  min_quantity: number
  unit: string
  description: string | null
}

export default function ProductsPage() {
  const { data, isLoading, mutate } = useSWR("/api/products", fetcher)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const products: Product[] = data?.products || []
  const categories = data?.categories || []

  const filtered = products.filter(
    (p) =>
      p.name.includes(search) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.category_name && p.category_name.includes(search))
  )

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/products/${deleteId}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      toast.success("تم حذف المنتج بنجاح")
      mutate()
    } catch {
      toast.error("حدث خطأ في حذف المنتج")
    }
    setDeleteId(null)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-balance">المنتجات</h2>
            <p className="text-muted-foreground text-sm mt-1">
              إدارة المنتجات والأصناف
            </p>
          </div>
          <Button
            onClick={() => {
              setEditProduct(null)
              setDialogOpen(true)
            }}
          >
            <Plus className="w-4 h-4 me-2" />
            إضافة منتج
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Package className="w-4 h-4 text-primary" />
                قائمة المنتجات
                <Badge variant="secondary" className="font-normal">
                  {products.length}
                </Badge>
              </CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="بحث بالاسم أو الكود..."
                  className="ps-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-14 animate-pulse bg-muted rounded" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Package className="w-10 h-10 mb-3" />
                <p className="text-sm">لا توجد منتجات</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">الكود</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">المنتج</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">التصنيف</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">سعر الشراء</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">سعر البيع</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">الكمية</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">الحد الأدنى</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-3 px-2 font-mono text-xs">{p.sku}</td>
                        <td className="py-3 px-2 font-medium">{p.name}</td>
                        <td className="py-3 px-2">
                          {p.category_name ? (
                            <Badge variant="secondary">{p.category_name}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="py-3 px-2">{formatCurrency(p.purchase_price)}</td>
                        <td className="py-3 px-2">{formatCurrency(p.sale_price)}</td>
                        <td className="py-3 px-2">
                          <Badge
                            variant={p.quantity <= p.min_quantity ? "destructive" : "secondary"}
                            className={
                              p.quantity <= p.min_quantity
                                ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                                : ""
                            }
                          >
                            {p.quantity} {p.unit}
                          </Badge>
                        </td>
                        <td className="py-3 px-2 text-muted-foreground">{p.min_quantity}</td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                setEditProduct(p)
                                setDialogOpen(true)
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span className="sr-only">تعديل</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(p.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="sr-only">حذف</span>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <ProductFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          product={editProduct}
          categories={categories}
          onSuccess={() => mutate()}
        />

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>هل أنت متأكد من حذف هذا المنتج؟</AlertDialogTitle>
              <AlertDialogDescription>
                لا يمكن التراجع عن هذا الإجراء. سيتم حذف المنتج نهائياً.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                حذف
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  )
}
