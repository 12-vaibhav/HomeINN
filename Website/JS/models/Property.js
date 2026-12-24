const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    type: {
        type: String,
        enum: ['hostel', 'flat', 'house', 'pg', 'homestay', 'airbnb'],
        required: true
    },
    stayType: {
        type: String,
        enum: ['long-term', 'short-stay', 'both'],
        default: 'long-term'
    },
    rent: { type: Number, default: 0 },
    pricePerNight: { type: Number, default: 0 },
    deposit: { type: Number, default: 0 },
    campusProximity: { type: String, required: true },
    distanceKm: { type: Number, default: 0 },
    description: { type: String, default: '' },
    rating: { type: Number, default: 4.0 },
    amenities: [{ type: String }],
    images: [{ type: String }],
    imageUrl: { type: String, default: '' },
    ownerName: { type: String, required: true },
    contactNumber: { type: String, required: true },
    isFeatured: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    ownerDeclarationAccepted: { type: Boolean, required: true, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Property || mongoose.model('Property', propertySchema);