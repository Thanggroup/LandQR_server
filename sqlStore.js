const sql = require("mssql");
require("dotenv").config();

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    instanceName: process.env.DB_INSTANCE,
    encrypt: false,
    trustServerCertificate: true,
  },
};

let poolPromise = null;

function getPool() {
  if (!poolPromise) {
    poolPromise = sql.connect(config);
  }

  return poolPromise;
}

async function saveParcel(parcel) {
  const pool = await getPool();

  const result = await pool
    .request()
    .input("version", sql.Int, parcel.version)
    .input("metadata", sql.NVarChar(sql.MAX), parcel.document?.metadata ?? null)
    .input("source_json", sql.NVarChar(sql.MAX), JSON.stringify(parcel)).query(`
            INSERT INTO Parcels (
                version,
                metadata,
                source_json
            )
            OUTPUT INSERTED.id
            VALUES (
                @version,
                @metadata,
                @source_json
            );
        `);

  return result.recordset[0].id;
}

async function getParcel(id) {
  const pool = await getPool();

  const result = await pool.request().input("id", sql.UniqueIdentifier, id)
    .query(`
            SELECT
                id,
                version,
                metadata,
                source_json,
                created_at,
                updated_at
            FROM Parcels
            WHERE id = @id;
        `);

  if (result.recordset.length === 0) {
    return null;
  }

  return result.recordset[0];
}

module.exports = {
  saveParcel,
  getParcel,
};
