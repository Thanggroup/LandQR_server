const express = require("express");
const cors = require("cors");

const { saveParcel, getParcel } = require("./store");

const { reconstructParcel } = require("./reconstructParcel");

const app = express();

app.use(cors());

app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/", function (request, response) {
  response.send("LandQR Server Running");
});

app.post("/publish", async function (request, response) {
  try {
    const parcel = request.body;

    if (!parcel || typeof parcel !== "object") {
      response.status(400).json({
        message: "Invalid parcel JSON.",
      });

      return;
    }

    const id = await saveParcel(parcel);

    response.json({
      id,
    });
  } catch (error) {
    console.error("Publish failed:", error);

    response.status(500).json({
      message: "Failed to publish parcel.",
    });
  }
});

app.get("/parcel/:id", async function (request, response) {
  try {
    const parcel = await getParcel(request.params.id);

    if (!parcel) {
      response.status(404).json({
        message: "Parcel not found.",
      });

      return;
    }

    const viewerParcel = reconstructParcel(parcel);

    response.json(viewerParcel);
  } catch (error) {
    console.error("Parcel fetch failed:", error);

    response.status(500).json({
      message: "Failed to retrieve parcel.",
    });
  }
});

app.listen(PORT, function () {
  console.log(`LandQR Server listening on http://localhost:${PORT}`);
});
