const viewerConfig = require("./viewerConfig");

function reconstructParcel(parcelData) {
  const planning = parcelData.document?.planning ?? {};

  const paragraphs = (planning.paragraphs ?? []).map((paragraph) => {
    const result = {
      reference: paragraph.reference,
    };

    if (paragraph.text != null) {
      result.text = paragraph.text;
    }

    const values = (paragraph.values ?? []).map((value) => ({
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
      surveyCorners: parcelData.parcel?.surveyCorners ?? [],
    },

    imagery: parcelData.imagery ?? null,

    document: {
      metadata: parcelData.document?.metadata,

      planning: {
        title: planning.title ?? "Thông tin qui hoạch",

        paragraphs,
      },
    },
  };
}

module.exports = {
  reconstructParcel,
};
