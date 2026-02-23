"use client"

import { useState } from "react"
import useSWR from "swr"
import { DashboardLayout } from "@/components/dashboard-layout"
import { InvoiceFormDialog } from "@/components/invoice-form-dialog"
import { InvoiceDetailDialog } from "@/components/invoice-detail-dialog"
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
import { Plus, Search, Eye, Trash2, Receipt, ShoppingCart } from "lucide-react"
import { toast } from "sonner"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
  }).format(amount)
}

interface InvoicesListProps {
  type: "purchase" | "sale"
}

interface Invoice {
  id: number
  invoice_number: string
  type: string
  party_name: string
  date: string
  total: number
  notes: string | null
}

export function InvoicesList({ type }: InvoicesListProps) {
  const { data, isLoading, mutate } = useSWR(`/api/invoices?type=${type}`, fetcher)
  const [search, setSearch] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [viewId, setViewId] = useState<number | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const invoices: Invoice[] = data || []
  const filtered = invoices.filter(
    (inv) =>
      inv.party_name.includes(search) ||
      (inv.invoice_number && inv.invoice_number.toLowerCase().includes(search.toLowerCase()))
  )

  const isPurchase = type === "purchase"
  const title = isPurchase ? "فواتير الشراء" : "فواتير البيع"
  const subtitle = isPurchase ? "إدارة فواتير المشتريات" : "إدارة فواتير المبيعات"
  const Icon = isPurchase ? ShoppingCart : Receipt

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/invoices/${deleteId}`, { method: "DELETE" })
      if (!res.ok) throw new Error()
      toast.success("تم حذف الفاتورة بنجاح")
      mutate()
    } catch {
      toast.error("حدث خطأ في حذف الفاتورة")
    }
    setDeleteId(null)
  }

  const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.total), 0)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-balance">{title}</h2>
            <p className="text-muted-foreground text-sm mt-1">{subtitle}</p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="w-4 h-4 me-2" />
            فاتورة جديدة
          </Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">عدد الفواتير</p>
                  <p className="text-2xl font-bold">{invoices.length}</p>
                </div>
                <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${isPurchase ? "bg-chart-1/10 text-chart-1" : "bg-success/10 text-success"}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المبلغ</p>
                  <p className="text-2xl font-bold">{formatCurrency(totalAmount)}</p>
                </div>
                <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${isPurchase ? "bg-chart-1/10 text-chart-1" : "bg-success/10 text-success"}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Icon className="w-4 h-4 text-primary" />
                {title}
                <Badge variant="secondary" className="font-normal">
                  {invoices.length}
                </Badge>
              </CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="بحث بالاسم أو رقم الفاتورة..."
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
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse bg-muted rounded" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Icon className="w-10 h-10 mb-3" />
                <p className="text-sm">لا توجد فواتير</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">رقم الفاتورة</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">
                        {isPurchase ? "المورد" : "العميل"}
                      </th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">التاريخ</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">المبلغ</th>
                      <th className="text-start py-3 px-2 font-medium text-muted-foreground">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((inv) => (
                      <tr
                        key={inv.id}
                        className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                      >
                        <td className="py-3 px-2 font-mono text-xs">
                          {inv.invoice_number}
                        </td>
                        <td className="py-3 px-2 font-medium">{inv.party_name}</td>
                        <td className="py-3 px-2 text-muted-foreground">
                          {new Date(inv.date).toLocaleDateString("ar-EG")}
                        </td>
                        <td className="py-3 px-2 font-semibold">
                          {formatCurrency(inv.total)}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setViewId(inv.id)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span className="sr-only">عرض</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(inv.id)}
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

        <InvoiceFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          type={type}
          onSuccess={() => mutate()}
        />

        <InvoiceDetailDialog
          open={!!viewId}
          onOpenChange={() => setViewId(null)}
          invoiceId={viewId}
        />

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>هل أنت متأكد من حذف هذه الفاتورة؟</AlertDialogTitle>
              <AlertDialogDescription>
                سيتم حذف الفاتورة وإعادة الكميات إلى المخزون. لا يمكن التراجع عن هذا الإجراء.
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
