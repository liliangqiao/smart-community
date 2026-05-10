const mysql = require('mysql2/promise');

async function main() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'smartcommunity'
  });

  try {
    // 1. 查看 bills 表结构
    console.log('=== bills 表结构 ===');
    const [columns] = await connection.query('DESC bills');
    console.table(columns);

    // 2. 检查并添加缺失的列
    const existingColumns = columns.map(col => col.Field);

    const columnsToAdd = [
      { name: 'water_fee', sql: 'ALTER TABLE bills ADD COLUMN water_fee DECIMAL(15,2) DEFAULT 0 AFTER property_fee' },
      { name: 'electricity_fee', sql: 'ALTER TABLE bills ADD COLUMN electricity_fee DECIMAL(15,2) DEFAULT 0 AFTER water_fee' },
      { name: 'gas_fee', sql: 'ALTER TABLE bills ADD COLUMN gas_fee DECIMAL(15,2) DEFAULT 0 AFTER electricity_fee' },
      { name: 'parking_fee', sql: 'ALTER TABLE bills ADD COLUMN parking_fee DECIMAL(15,2) DEFAULT 0 AFTER gas_fee' },
      { name: 'other_fees', sql: 'ALTER TABLE bills ADD COLUMN other_fees DECIMAL(15,2) DEFAULT 0 AFTER parking_fee' },
      { name: 'check_in_date', sql: 'ALTER TABLE bills ADD COLUMN check_in_date DATETIME AFTER other_fees' }
    ];

    for (const col of columnsToAdd) {
      if (!existingColumns.includes(col.name)) {
        console.log(`\n添加列: ${col.name}`);
        try {
          await connection.query(col.sql);
          console.log(`✓ ${col.name} 已添加`);
        } catch (err) {
          if (err.code === 'ER_DUP_FIELDNAME') {
            console.log(`⚠ ${col.name} 已存在，跳过`);
          } else {
            throw err;
          }
        }
      } else {
        console.log(`✓ ${col.name} 已存在`);
      }
    }

    // 3. 查看最新生成的账单
    console.log('\n=== 最新账单 (前5条) ===');
    const [bills] = await connection.query(
      'SELECT id, bill_id, owner_name, property_area, unit_price, property_fee, water_fee, electricity_fee, total_amount FROM bills ORDER BY id DESC LIMIT 5'
    );
    console.table(bills);

  } finally {
    await connection.end();
  }
}

main().catch(console.error);
