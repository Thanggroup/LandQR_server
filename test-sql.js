const { testConnection } = require("./sqlStore");

async function main() {
  try {
    await testConnection();

    console.log("SQL Server connection successful.");
  } catch (error) {
    console.error("SQL Server connection failed.");

    console.error(error);
    process.exit(1);
  }
}

main();
