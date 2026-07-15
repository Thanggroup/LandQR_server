const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const {
    saveParcel,
    getParcel
} = require("./memoryStore");

const app = express();

app.use(cors());

app.use(express.json());

const PORT = process.env.PORT || 3000;

app.get("/", function (request, response) {
    response.send("LandQR Server Running");
});

app.post("/publish", function (request, response) {

    const parcel = request.body;

    const id = crypto.randomUUID();

    saveParcel(id, parcel);

    response.json({
        id: id
    });

});

app.get("/parcel/:id", function (request, response) {

    const parcel = getParcel(
        request.params.id
    );

    if (!parcel) {

        response.status(404).json({
            message: "Parcel not found."
        });

        return;
    }

    response.json(parcel);

});

app.listen(PORT, function () {
    console.log(
        `LandQR Server listening on http://localhost:${PORT}`
    );
});