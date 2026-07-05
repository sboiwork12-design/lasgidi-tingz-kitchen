const initSqlJs = require('sql.js');

async function main() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run("CREATE TABLE test (id TEXT PRIMARY KEY, val TEXT);");
  
  console.log("Running BEGIN TRANSACTION");
  db.run("BEGIN TRANSACTION;");
  
  console.log("Running INSERT");
  db.run("INSERT INTO test VALUES (?, ?);", ['1', 'hello']);
  
  console.log("Exporting database");
  const data = db.export();
  
  console.log("Running COMMIT");
  try {
    db.run("COMMIT;");
    console.log("COMMIT succeeded!");
  } catch (err) {
    console.error("COMMIT failed:", err);
  }
}

main();
