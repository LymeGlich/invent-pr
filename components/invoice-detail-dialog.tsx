"use client"

import useSWR from "swr"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
  }).format(amount)
}

interface InvoiceDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invoiceId: number | null
}

export function InvoiceDetailDialog({
  open,
  onOpenChange,
  invoiceId,
}: InvoiceDetailDialogProps) {
  const { data, isLoading } = useSWR(
    invoiceId && open ? `/api/invoices/${invoiceId}` : null,
    fetcher
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            تفاصيل الفاتورة
            {data?.invoice_number && (
              <Badge variant="secondary" className="font-mono">
                {data.invoice_number}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 animate-pulse bg-muted rounded" />
            ))}
          </div>
        ) : data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">النوع:</span>
                <Badge
                  variant="secondary"
                  className={`ms-2 ${
                    data.type === "purchase"
                      ? "bg-chart-1/10 text-chart-1"
                      : "bg-success/10 text-success"
                  }`}
                >
                  {data.type === "purchase" ? "فاتورة شراء" : "فاتورة بيع"}
                </Badge>
              </div>
              <div>
                <span className="text-muted-foreground">التاريخ:</span>
                <span className="ms-2 font-medium">
                  {new Date(data.date).toLocaleDateString("ar-EG")}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">
                  {data.type === "purchase" ? "المورد:" : "العميل:"}
                </span>
                <span className="ms-2 font-medium">{data.party_name}</span>
              </div>
              {data.notes && (
                <div className="col-span-2">
                  <span className="text-muted-foreground">ملاحظات:</span>
                  <span className="ms-2">{data.notes}</span>
                </div>
              )}
            </div>

            <Separator />

            <div>
              <h4 className="text-sm font-semibold mb-3">بنود الفاتورة</h4>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-start py-2 font-medium text-muted-foreground">
                      المنتج
                    </th>
                    <th className="text-start py-2 font-medium text-muted-foreground">
                      الكمية
                    </th>
                    <th className="text-start py-2 font-medium text-muted-foreground">
                      السعر
                    </th>
                    <th className="text-start py-2 font-medium text-muted-foreground">
                      الإجمالي
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items?.map(
                    (item: {
                      id: number
                      product_name: string
                      quantity: number
                      unit_price: number
                      total: number
                    }) => (
                      <tr key={item.id} className="border-b border-border last:border-0">
                        <td className="py-2">{item.product_name}</td>
                        <td className="py-2">{item.quantity}</td>
                        <td className="py-2">{formatCurrency(item.unit_price)}</td>
                        <td className="py-2 font-medium">{formatCurrency(item.total)}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="font-semibold">الإجمالي</span>
              <span className="text-lg font-bold text-primary">
                {formatCurrency(data.total)}
              </span>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
