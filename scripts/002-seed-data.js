import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function seed() {
  console.log('Seeding data...');

  // Clear existing data
  await sql`DELETE FROM invoice_items`;
  await sql`DELETE FROM invoices`;
  await sql`DELETE FROM products`;
  await sql`DELETE FROM categories`;
  console.log('Cleared existing data');

  // Insert categories
  const catNames = ['إلكترونيات', 'أثاث', 'ملابس', 'أغذية', 'أدوات مكتبية'];
  const catMap = {};
  for (const name of catNames) {
    const res = await sql`INSERT INTO categories (name) VALUES (${name}) RETURNING id`;
    catMap[name] = res[0].id;
  }
  console.log('Inserted categories');

  // Insert products (using correct columns: purchase_price, sale_price, sku)
  const products = [
    { name: 'لابتوب HP', sku: 'ELEC-001', cat: 'إلكترونيات', sale_price: 3500, purchase_price: 2800, quantity: 15, min_quantity: 5, unit: 'قطعة' },
    { name: 'شاشة سامسونج 27"', sku: 'ELEC-002', cat: 'إلكترونيات', sale_price: 1200, purchase_price: 900, quantity: 25, min_quantity: 5, unit: 'قطعة' },
    { name: 'لوحة مفاتيح لاسلكية', sku: 'ELEC-003', cat: 'إلكترونيات', sale_price: 150, purchase_price: 90, quantity: 50, min_quantity: 10, unit: 'قطعة' },
    { name: 'ماوس لوجيتك', sku: 'ELEC-004', cat: 'إلكترونيات', sale_price: 80, purchase_price: 45, quantity: 3, min_quantity: 10, unit: 'قطعة' },
    { name: 'مكتب خشبي', sku: 'FURN-001', cat: 'أثاث', sale_price: 800, purchase_price: 500, quantity: 10, min_quantity: 3, unit: 'قطعة' },
    { name: 'كرسي مكتب', sku: 'FURN-002', cat: 'أثاث', sale_price: 600, purchase_price: 350, quantity: 8, min_quantity: 3, unit: 'قطعة' },
    { name: 'خزانة ملفات', sku: 'FURN-003', cat: 'أثاث', sale_price: 450, purchase_price: 280, quantity: 12, min_quantity: 3, unit: 'قطعة' },
    { name: 'قميص رجالي', sku: 'CLT-001', cat: 'ملابس', sale_price: 120, purchase_price: 65, quantity: 100, min_quantity: 20, unit: 'قطعة' },
    { name: 'بنطلون جينز', sku: 'CLT-002', cat: 'ملابس', sale_price: 200, purchase_price: 110, quantity: 4, min_quantity: 15, unit: 'قطعة' },
    { name: 'أرز بسمتي 5 كجم', sku: 'FOOD-001', cat: 'أغذية', sale_price: 45, purchase_price: 30, quantity: 200, min_quantity: 20, unit: 'كيس' },
    { name: 'زيت زيتون 1 لتر', sku: 'FOOD-002', cat: 'أغذية', sale_price: 65, purchase_price: 40, quantity: 2, min_quantity: 10, unit: 'زجاجة' },
    { name: 'أقلام حبر (عبوة 12)', sku: 'OFF-001', cat: 'أدوات مكتبية', sale_price: 25, purchase_price: 12, quantity: 150, min_quantity: 30, unit: 'عبوة' },
    { name: 'دفتر ملاحظات A4', sku: 'OFF-002', cat: 'أدوات مكتبية', sale_price: 15, purchase_price: 7, quantity: 300, min_quantity: 50, unit: 'قطعة' },
    { name: 'سماعات بلوتوث', sku: 'ELEC-005', cat: 'إلكترونيات', sale_price: 250, purchase_price: 150, quantity: 30, min_quantity: 5, unit: 'قطعة' },
    { name: 'طاولة اجتماعات', sku: 'FURN-004', cat: 'أثاث', sale_price: 2000, purchase_price: 1300, quantity: 5, min_quantity: 2, unit: 'قطعة' },
  ];

  const prodMap = {};
  for (const p of products) {
    const res = await sql`
      INSERT INTO products (name, sku, category_id, purchase_price, sale_price, quantity, min_quantity, unit)
      VALUES (${p.name}, ${p.sku}, ${catMap[p.cat]}, ${p.purchase_price}, ${p.sale_price}, ${p.quantity}, ${p.min_quantity}, ${p.unit})
      RETURNING id
    `;
    prodMap[p.name] = { id: res[0].id, ...p };
  }
  console.log('Inserted', Object.keys(prodMap).length, 'products');

  // Helper to create invoice
  async function createInvoice(type, partyName, date, items) {
    const total = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
    const inv = await sql`
      INSERT INTO invoices (type, party_name, date, total, notes)
      VALUES (${type}, ${partyName}, ${date}, ${total}, NULL)
      RETURNING id
    `;
    const id = inv[0].id;
    const prefix = type === 'purchase' ? 'PUR' : 'SAL';
    await sql`UPDATE invoices SET invoice_number = ${prefix + '-' + String(id).padStart(6, '0')} WHERE id = ${id}`;
    for (const item of items) {
      await sql`
        INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity, unit_price, total)
        VALUES (${id}, ${item.product_id}, ${item.product_name}, ${item.quantity}, ${item.unit_price}, ${item.quantity * item.unit_price})
      `;
    }
    return id;
  }

  // Purchase invoices
  await createInvoice('purchase', 'شركة التقنية الحديثة', '2026-01-10', [
    { product_id: prodMap['لابتوب HP'].id, product_name: 'لابتوب HP', quantity: 10, unit_price: 2800 },
    { product_id: prodMap['شاشة سامسونج 27"'].id, product_name: 'شاشة سامسونج 27"', quantity: 15, unit_price: 900 },
  ]);
  await createInvoice('purchase', 'مؤسسة الأثاث المتميز', '2026-01-18', [
    { product_id: prodMap['مكتب خشبي'].id, product_name: 'مكتب خشبي', quantity: 5, unit_price: 500 },
    { product_id: prodMap['كرسي مكتب'].id, product_name: 'كرسي مكتب', quantity: 8, unit_price: 350 },
    { product_id: prodMap['خزانة ملفات'].id, product_name: 'خزانة ملفات', quantity: 10, unit_price: 280 },
  ]);
  await createInvoice('purchase', 'مصنع النسيج الوطني', '2026-02-01', [
    { product_id: prodMap['قميص رجالي'].id, product_name: 'قميص رجالي', quantity: 50, unit_price: 65 },
    { product_id: prodMap['بنطلون جينز'].id, product_name: 'بنطلون جينز', quantity: 20, unit_price: 110 },
  ]);
  console.log('Inserted purchase invoices');

  // Sale invoices
  await createInvoice('sale', 'شركة النور للتجارة', '2026-02-05', [
    { product_id: prodMap['لابتوب HP'].id, product_name: 'لابتوب HP', quantity: 3, unit_price: 3500 },
    { product_id: prodMap['شاشة سامسونج 27"'].id, product_name: 'شاشة سامسونج 27"', quantity: 5, unit_price: 1200 },
    { product_id: prodMap['لوحة مفاتيح لاسلكية'].id, product_name: 'لوحة مفاتيح لاسلكية', quantity: 10, unit_price: 150 },
  ]);
  await createInvoice('sale', 'محلات السعادة', '2026-02-12', [
    { product_id: prodMap['كرسي مكتب'].id, product_name: 'كرسي مكتب', quantity: 3, unit_price: 600 },
    { product_id: prodMap['قميص رجالي'].id, product_name: 'قميص رجالي', quantity: 30, unit_price: 120 },
  ]);
  await createInvoice('sale', 'مكتبة المعرفة', '2026-02-18', [
    { product_id: prodMap['أقلام حبر (عبوة 12)'].id, product_name: 'أقلام حبر (عبوة 12)', quantity: 15, unit_price: 25 },
    { product_id: prodMap['دفتر ملاحظات A4'].id, product_name: 'دفتر ملاحظات A4', quantity: 50, unit_price: 15 },
  ]);
  await createInvoice('sale', 'معرض الإلكترونيات', '2026-02-20', [
    { product_id: prodMap['سماعات بلوتوث'].id, product_name: 'سماعات بلوتوث', quantity: 8, unit_price: 250 },
    { product_id: prodMap['ماوس لوجيتك'].id, product_name: 'ماوس لوجيتك', quantity: 15, unit_price: 80 },
  ]);
  console.log('Inserted sale invoices');

  console.log('Seeding complete!');
}

seed().catch(console.error);
