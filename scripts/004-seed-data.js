import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function seed() {
  console.log('Seeding data...');

  // Categories
  const cats = [
    'إلكترونيات',
    'أجهزة منزلية',
    'مستلزمات مكتبية',
    'أدوات صيانة',
    'ملابس'
  ];
  for (const c of cats) {
    await sql`INSERT INTO categories (name) VALUES (${c}) ON CONFLICT (name) DO NOTHING`;
  }
  console.log('Categories seeded');

  // Get category IDs
  const categories = await sql`SELECT id, name FROM categories ORDER BY id`;
  const catMap = {};
  for (const c of categories) catMap[c.name] = c.id;

  // Products
  const products = [
    { name: 'هاتف سامسونج A54', sku: 'ELEC-001', cat: 'إلكترونيات', pp: 3500, sp: 4200, qty: 25, min: 5, unit: 'قطعة' },
    { name: 'سماعة بلوتوث', sku: 'ELEC-002', cat: 'إلكترونيات', pp: 150, sp: 250, qty: 50, min: 10, unit: 'قطعة' },
    { name: 'شاحن سريع', sku: 'ELEC-003', cat: 'إلكترونيات', pp: 80, sp: 130, qty: 100, min: 20, unit: 'قطعة' },
    { name: 'لابتوب HP', sku: 'ELEC-004', cat: 'إلكترونيات', pp: 8000, sp: 9500, qty: 10, min: 3, unit: 'قطعة' },
    { name: 'غسالة ملابس توشيبا', sku: 'HOME-001', cat: 'أجهزة منزلية', pp: 5000, sp: 6200, qty: 8, min: 3, unit: 'قطعة' },
    { name: 'ثلاجة شارب', sku: 'HOME-002', cat: 'أجهزة منزلية', pp: 7000, sp: 8500, qty: 5, min: 2, unit: 'قطعة' },
    { name: 'مكيف سبليت', sku: 'HOME-003', cat: 'أجهزة منزلية', pp: 4500, sp: 5800, qty: 12, min: 3, unit: 'قطعة' },
    { name: 'ورق طباعة A4', sku: 'OFF-001', cat: 'مستلزمات مكتبية', pp: 35, sp: 50, qty: 200, min: 50, unit: 'رزمة' },
    { name: 'حبر طابعة HP', sku: 'OFF-002', cat: 'مستلزمات مكتبية', pp: 120, sp: 180, qty: 30, min: 10, unit: 'قطعة' },
    { name: 'دباسة معدنية', sku: 'OFF-003', cat: 'مستلزمات مكتبية', pp: 15, sp: 25, qty: 3, min: 10, unit: 'قطعة' },
    { name: 'مفك كهربائي', sku: 'TOOL-001', cat: 'أدوات صيانة', pp: 200, sp: 300, qty: 15, min: 5, unit: 'قطعة' },
    { name: 'شنطة عدة كاملة', sku: 'TOOL-002', cat: 'أدوات صيانة', pp: 350, sp: 500, qty: 2, min: 5, unit: 'قطعة' },
    { name: 'قميص رجالي', sku: 'CLO-001', cat: 'ملابس', pp: 100, sp: 180, qty: 60, min: 15, unit: 'قطعة' },
    { name: 'بنطلون جينز', sku: 'CLO-002', cat: 'ملابس', pp: 150, sp: 250, qty: 40, min: 10, unit: 'قطعة' },
  ];

  for (const p of products) {
    await sql`
      INSERT INTO products (name, sku, category_id, purchase_price, sale_price, quantity, min_quantity, unit)
      VALUES (${p.name}, ${p.sku}, ${catMap[p.cat]}, ${p.pp}, ${p.sp}, ${p.qty}, ${p.min}, ${p.unit})
      ON CONFLICT (sku) DO NOTHING
    `;
  }
  console.log('Products seeded');

  // Purchase invoices
  const purchaseInvoices = [
    { party: 'شركة التقنية الحديثة', date: '2026-01-15', items: [
      { sku: 'ELEC-001', qty: 30, price: 3500 },
      { sku: 'ELEC-002', qty: 60, price: 150 },
    ]},
    { party: 'مصنع الأجهزة المنزلية', date: '2026-01-20', items: [
      { sku: 'HOME-001', qty: 10, price: 5000 },
      { sku: 'HOME-002', qty: 8, price: 7000 },
    ]},
    { party: 'مكتبة النور', date: '2026-02-01', items: [
      { sku: 'OFF-001', qty: 300, price: 35 },
      { sku: 'OFF-002', qty: 50, price: 120 },
    ]},
  ];

  for (const inv of purchaseInvoices) {
    let total = 0;
    for (const item of inv.items) total += item.qty * item.price;
    const result = await sql`
      INSERT INTO invoices (type, party_name, date, total)
      VALUES ('purchase', ${inv.party}, ${inv.date}, ${total})
      RETURNING id
    `;
    const invoiceId = result[0].id;
    for (const item of inv.items) {
      const prodResult = await sql`SELECT id, name FROM products WHERE sku = ${item.sku}`;
      if (prodResult.length > 0) {
        await sql`
          INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity, unit_price, total)
          VALUES (${invoiceId}, ${prodResult[0].id}, ${prodResult[0].name}, ${item.qty}, ${item.price}, ${item.qty * item.price})
        `;
      }
    }
  }
  console.log('Purchase invoices seeded');

  // Sale invoices
  const saleInvoices = [
    { party: 'محل الإلكترونيات السعيد', date: '2026-02-05', items: [
      { sku: 'ELEC-001', qty: 5, price: 4200 },
      { sku: 'ELEC-003', qty: 10, price: 130 },
    ]},
    { party: 'شركة المكاتب الذهبية', date: '2026-02-10', items: [
      { sku: 'OFF-001', qty: 100, price: 50 },
      { sku: 'OFF-002', qty: 20, price: 180 },
    ]},
    { party: 'معرض الملابس العصرية', date: '2026-02-15', items: [
      { sku: 'CLO-001', qty: 20, price: 180 },
      { sku: 'CLO-002', qty: 15, price: 250 },
    ]},
  ];

  for (const inv of saleInvoices) {
    let total = 0;
    for (const item of inv.items) total += item.qty * item.price;
    const result = await sql`
      INSERT INTO invoices (type, party_name, date, total)
      VALUES ('sale', ${inv.party}, ${inv.date}, ${total})
      RETURNING id
    `;
    const invoiceId = result[0].id;
    for (const item of inv.items) {
      const prodResult = await sql`SELECT id, name FROM products WHERE sku = ${item.sku}`;
      if (prodResult.length > 0) {
        await sql`
          INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity, unit_price, total)
          VALUES (${invoiceId}, ${prodResult[0].id}, ${prodResult[0].name}, ${item.qty}, ${item.price}, ${item.qty * item.price})
        `;
      }
    }
  }
  console.log('Sale invoices seeded');

  console.log('All data seeded successfully!');
}

seed().catch(console.error);
