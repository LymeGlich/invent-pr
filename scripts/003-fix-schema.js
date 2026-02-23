import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

async function fix() {
  console.log('Fixing schema...');

  // Drop all existing tables and recreate with correct schema
  await sql`DROP TABLE IF EXISTS invoice_items CASCADE`;
  await sql`DROP TABLE IF EXISTS invoices CASCADE`;
  await sql`DROP TABLE IF EXISTS products CASCADE`;
  await sql`DROP TABLE IF EXISTS categories CASCADE`;

  await sql`
    CREATE TABLE categories (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  console.log('Created categories table');

  await sql`
    CREATE TABLE products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      sku VARCHAR(100) UNIQUE,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      purchase_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      sale_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_quantity INTEGER NOT NULL DEFAULT 5,
      unit VARCHAR(50) DEFAULT 'قطعة',
      description TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;
  console.log('Created products table');

  await sql`
    CREATE TABLE invoices (
      id SERIAL PRIMARY KEY,
      invoice_number VARCHAR(50) UNIQUE,
      type VARCHAR(20) NOT NULL CHECK (type IN ('purchase', 'sale')),
      party_name VARCHAR(255) NOT NULL,
      date DATE NOT NULL DEFAULT CURRENT_DATE,
      total DECIMAL(12,2) NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  console.log('Created invoices table');

  await sql`
    CREATE TABLE invoice_items (
      id SERIAL PRIMARY KEY,
      invoice_id INTEGER REFERENCES invoices(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name VARCHAR(255) NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(12,2) NOT NULL,
      total DECIMAL(12,2) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  console.log('Created invoice_items table');

  // Auto-generate invoice numbers
  await sql`
    CREATE OR REPLACE FUNCTION generate_invoice_number()
    RETURNS TRIGGER AS $$
    BEGIN
      IF NEW.invoice_number IS NULL THEN
        IF NEW.type = 'purchase' THEN
          NEW.invoice_number := 'PUR-' || LPAD(NEW.id::text, 6, '0');
        ELSE
          NEW.invoice_number := 'SAL-' || LPAD(NEW.id::text, 6, '0');
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `;

  await sql`
    DROP TRIGGER IF EXISTS set_invoice_number ON invoices
  `;

  await sql`
    CREATE TRIGGER set_invoice_number
    BEFORE INSERT ON invoices
    FOR EACH ROW
    EXECUTE FUNCTION generate_invoice_number()
  `;

  console.log('Schema fixed successfully!');
}

fix().catch(console.error);
