const { randomUUID } = require("node:crypto");

const parcels = new Map();

function saveParcel(parcel) {
  const id = randomUUID();
  parcels.set(id, parcel);
  return id;
}

function getParcel(id) {
  return parcels.get(id) ?? null;
}

module.exports = {
  saveParcel,
  getParcel,
};
