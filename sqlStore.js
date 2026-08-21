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
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    const parcelResult = await new sql.Request(transaction)
      .input("version", sql.Int, parcel.version)
      .input("metadata", sql.NVarChar(sql.MAX), parcel.document.metadata)
      .input("source_json", sql.NVarChar(sql.MAX), JSON.stringify(parcel))
      .query(`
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

    const parcelId = parcelResult.recordset[0].id;

    /*
     * Survey corners
     */

    const corners = parcel.parcel?.surveyCorners ?? [];

    for (const corner of corners) {
      await new sql.Request(transaction)
        .input("parcel_id", sql.UniqueIdentifier, parcelId)
        .input("corner_number", sql.Int, corner.id)
        .input("vn2000_easting", sql.Decimal(18, 2), corner.vn2000.easting)
        .input("vn2000_northing", sql.Decimal(18, 2), corner.vn2000.northing)
        .input("wgs84_latitude", sql.Decimal(20, 15), corner.wgs84.latitude)
        .input("wgs84_longitude", sql.Decimal(20, 15), corner.wgs84.longitude)
        .query(`
                    INSERT INTO SurveyCorners (
                        parcel_id,
                        corner_number,
                        vn2000_easting,
                        vn2000_northing,
                        wgs84_latitude,
                        wgs84_longitude
                    )
                    VALUES (
                        @parcel_id,
                        @corner_number,
                        @vn2000_easting,
                        @vn2000_northing,
                        @wgs84_latitude,
                        @wgs84_longitude
                    );
                `);
    }

    /*
     * Planning paragraphs
     */

    const paragraphs = parcel.document?.planning?.paragraphs ?? [];

    for (
      let paragraphIndex = 0;
      paragraphIndex < paragraphs.length;
      paragraphIndex++
    ) {
      const paragraph = paragraphs[paragraphIndex];

      const paragraphResult = await new sql.Request(transaction)
        .input("parcel_id", sql.UniqueIdentifier, parcelId)
        .input("paragraph_order", sql.Int, paragraphIndex)
        .input("reference", sql.NVarChar(sql.MAX), paragraph.reference)
        .input("text", sql.NVarChar(sql.MAX), paragraph.text ?? null).query(`
                        INSERT INTO PlanningParagraphs (
                            parcel_id,
                            paragraph_order,
                            reference,
                            text
                        )
                        OUTPUT INSERTED.id
                        VALUES (
                            @parcel_id,
                            @paragraph_order,
                            @reference,
                            @text
                        );
                    `);

      const paragraphId = paragraphResult.recordset[0].id;

      /*
       * Planning values
       */

      const values = paragraph.values ?? [];

      for (let valueIndex = 0; valueIndex < values.length; valueIndex++) {
        const value = values[valueIndex];

        await new sql.Request(transaction)
          .input("paragraph_id", sql.Int, paragraphId)
          .input("value_order", sql.Int, valueIndex)
          .input("label", sql.NVarChar(sql.MAX), value.label)
          .input("value", sql.NVarChar(sql.MAX), value.value)
          .input("text", sql.NVarChar(sql.MAX), value.text).query(`
                        INSERT INTO PlanningValues (
                            paragraph_id,
                            value_order,
                            label,
                            value,
                            text
                        )
                        VALUES (
                            @paragraph_id,
                            @value_order,
                            @label,
                            @value,
                            @text
                        );
                    `);
      }
    }

    await transaction.commit();

    return parcelId;
  } catch (error) {
    await transaction.rollback();

    throw error;
  }
}

async function getParcel(id) {
  const pool = await getPool();

  const parcelRequest = pool.request();

  const parcelResult = await parcelRequest.input("id", sql.UniqueIdentifier, id)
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

  if (parcelResult.recordset.length === 0) {
    return null;
  }

  const parcel = parcelResult.recordset[0];

  const cornersResult = await pool
    .request()
    .input("parcel_id", sql.UniqueIdentifier, id).query(`
      SELECT
        corner_number,
        vn2000_easting,
        vn2000_northing,
        wgs84_latitude,
        wgs84_longitude
      FROM SurveyCorners
      WHERE parcel_id = @parcel_id
      ORDER BY corner_number;
    `);

  const paragraphsResult = await pool
    .request()
    .input("parcel_id", sql.UniqueIdentifier, id).query(`
      SELECT
        id,
        paragraph_order,
        reference,
        text
      FROM PlanningParagraphs
      WHERE parcel_id = @parcel_id
      ORDER BY paragraph_order;
    `);

  const valuesResult = await pool
    .request()
    .input("parcel_id", sql.UniqueIdentifier, id).query(`
      SELECT
        pv.paragraph_id,
        pv.value_order,
        pv.label,
        pv.value,
        pv.text
      FROM PlanningValues pv
      INNER JOIN PlanningParagraphs pp
        ON pv.paragraph_id = pp.id
      WHERE pp.parcel_id = @parcel_id
      ORDER BY
        pp.paragraph_order,
        pv.value_order;
    `);

  return {
    ...parcel,

    surveyCorners: cornersResult.recordset,

    planningParagraphs: paragraphsResult.recordset,

    planningValues: valuesResult.recordset,
  };
}

module.exports = {
  saveParcel,
  getParcel,
};
