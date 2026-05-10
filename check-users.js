const mysql = require('mysql2/promise');

async function checkUser() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '123456',
    database: 'smartcommunity'
  });

  const [rows] = await connection.execute("SELECT * FROM users");
  console.log('All users:', JSON.stringify(rows, null, 2));

  await connection.end();
}

checkUser().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});