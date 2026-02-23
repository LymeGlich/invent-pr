"use client"

import { useState, useEffect } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Plus, Trash2 } from "lucide-react"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

interface InvoiceItem {
  product_id: number
  product_name: string
  quantity: number
  unit_price: number
}

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: "purchase" | "sale"
  onSuccess: () => void
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("ar-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function InvoiceFormDialog({
  open,
  onOpenChange,
  type,
  onSuccess,
}: InvoiceFormDialogProps) {
  const { data: productsData } = useSWR(open ? "/api/products" : null, fetcher)
  const products = productsData?.products || []

  const [partyName, setPartyName] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<InvoiceItem[]>([
    { product_id: 0, product_name: "", quantity: 1, unit_price: 0 },
  ])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setPartyName("")
      setDate(new Date().toISOString().split("T")[0])
      setNotes("")
      setItems([{ product_id: 0, product_name: "", quantity: 1, unit_price: 0 }])
    }
  }, [open])

  function addItem() {
    setItems([...items, { product_id: 0, product_name: "", quantity: 1, unit_price: 0 }])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setItems(items.filter((_, i) => i !== index))
  }

  function updateItem(index: number, updates: Partial<InvoiceItem>) {
    setItems(items.map((item, i) => (i === index ? { ...item, ...updates } : item)))
  }

  function selectProduct(index: number, productId: string) {
    const product = products.find((p: { id: number }) => p.id === parseInt(productId))
    if (product) {
      updateItem(index, {
        product_id: product.id,
        product_name: product.name,
        unit_price: type === "purchase" ? product.purchase_price : product.sale_price,
      })
    }
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!partyName) {
      toast.error(type === "purchase" ? "اسم المورد مطلوب" : "اسم العميل مطلوب")
      return
    }
    const validItems = items.filter((i) => i.product_id && i.quantity > 0)
    if (validItems.length === 0) {
      toast.error("أضف منتج واحد على الأقل")
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          party_name: partyName,
          date,
          notes: notes || null,
          items: validItems,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success("تم إنشاء الفاتورة بنجاح")
      onSuccess()
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>
            {type === "purchase" ? "فاتورة شراء جديدة" : "فاتورة بيع جديدة"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{type === "purchase" ? "اسم المورد *" : "اسم العميل *"}</Label>
              <Input
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={type === "purchase" ? "اسم المورد" : "اسم العميل"}
              />
            </div>
            <div className="space-y-2">
              <Label>التاريخ</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">بنود الفاتورة</Label>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="w-3.5 h-3.5 me-1" />
                إضافة بند
              </Button>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[1fr_80px_100px_100px_40px] gap-2 items-end"
                >
                  <div className="space-y-1">
                    {index === 0 && (
                      <Label className="text-xs text-muted-foreground">المنتج</Label>
                    )}
                    <Select
                      value={item.product_id?.toString() || "0"}
                      onValueChange={(val) => selectProduct(index, val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="اختر المنتج" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p: { id: number; name: string; sku: string }) => (
                          <SelectItem key={p.id} value={p.id.toString()}>
                            {p.name} ({p.sku})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    {index === 0 && (
                      <Label className="text-xs text-muted-foreground">الكمية</Label>
                    )}
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, { quantity: parseInt(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    {index === 0 && (
                      <Label className="text-xs text-muted-foreground">السعر</Label>
                    )}
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) =>
                        updateItem(index, {
                          unit_price: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    {index === 0 && (
                      <Label className="text-xs text-muted-foreground">الإجمالي</Label>
                    )}
                    <div className="h-9 flex items-center px-2 text-sm font-medium bg-muted rounded-md">
                      {formatCurrency(item.quantity * item.unit_price)}
                    </div>
                  </div>
                  <div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-destructive hover:text-destructive"
                      onClick={() => removeItem(index)}
                      disabled={items.length <= 1}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="font-semibold">الإجمالي الكلي</span>
              <span className="text-lg font-bold text-primary">
                {formatCurrency(total)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>ملاحظات</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات إضافية (اختياري)"
              rows={2}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Spinner className="w-4 h-4 me-2" />}
              إنشاء الفاتورة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
