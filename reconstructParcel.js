const viewerConfig = require("./viewerConfig");

function reconstructParcel(parcelData) {
  const source = JSON.parse(parcelData.source_json);

  const paragraphs = parcelData.planningParagraphs.map((paragraph) => {
    const result = {
      reference: paragraph.reference,
    };

    if (paragraph.text !== null) {
      result.text = paragraph.text;
    }

    const values = parcelData.planningValues
      .filter((value) => value.paragraph_id === paragraph.id)
      .sort((a, b) => a.value_order - b.value_order)
      .map((value) => ({
        label: value.label,
        value: value.value,
        text: value.text,
      }));

    if (values.length > 0) {
      result.values = values;
    }

    return result;
  });

  return {
    version: parcelData.version,

    viewer: {
      cesium: {
        accessToken: viewerConfig.cesium.accessToken,
        parcelHeight: viewerConfig.cesium.parcelHeight,
      },
    },

    parcel: {
      surveyCorners: parcelData.surveyCorners.map((corner) => ({
        id: corner.corner_number,
        vn2000: {
          easting: corner.vn2000_easting,
          northing: corner.vn2000_northing,
        },
        wgs84: {
          latitude: corner.wgs84_latitude,
          longitude: corner.wgs84_longitude,
        },
      })),
    },

    imagery: source.imagery ?? null,

    document: {
      metadata: parcelData.metadata,

      planning: {
        title: source.document?.planning?.title ?? "Thông tin qui hoạch",

        paragraphs,
      },
    },
  };
}

module.exports = {
  reconstructParcel,
};
