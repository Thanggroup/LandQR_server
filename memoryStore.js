const parcels = new Map();

function saveParcel(id, parcel) {
    parcels.set(id, parcel);
}

function getParcel(id) {
    return parcels.get(id);
}

module.exports = {
    saveParcel,
    getParcel
};