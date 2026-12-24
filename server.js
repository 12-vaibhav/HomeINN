if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const Property = require('./Website/JS/models/Property');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express Session setup with secure secret key
app.use(session({
    secret: 'homeinn_secure_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'Website', 'uploads', 'properties');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'homeinn-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files (JPG, PNG, WEBP) are allowed.'), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});

// Serving static frontend files and uploaded property images
app.use('/uploads', express.static(path.join(__dirname, 'Website', 'uploads')));
app.use(express.static(path.join(__dirname, 'Website')));

// MongoDB Connection (Fallback to local MongoDB or memory structure)
// const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/homeinn_db';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/homeinn_db';
const parsedUri = MONGO_URI.match(/^mongodb(?:\+srv)?:\/\/([^:]+):([^@]+)@([^/]+)\/([^?]+)/);
console.log('URI check:', {
  matched: !!parsedUri,
  scheme: MONGO_URI.split(':')[0],
  user: parsedUri?.[1],
  passLen: parsedUri?.[2]?.length,
  host: parsedUri?.[3],
  db: parsedUri?.[4],
  hasWhitespace: /\s/.test(MONGO_URI)
});
mongoose.connect(MONGO_URI)
mongoose.connect(MONGO_URI)
    .then(() => console.log(' Connected to MongoDB HomeINN Database'))
    .catch(err => console.warn(' MongoDB connection warning (Running in offline fallback mode):', err.message));

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['student', 'owner'], default: 'student' },
    createdAt: { type: Date, default: Date.now }
});
const User = mongoose.models.User || mongoose.model('User', UserSchema);

// API Endpoints: Properties
app.get('/api/properties', async (req, res) => {
    try {
        const filter = {};
        if (req.query.stayType && req.query.stayType !== 'all') {
            filter.stayType = { $in: [req.query.stayType, 'both'] };
        }
        const properties = await Property.find(filter).sort({ isFeatured: -1, createdAt: -1 });
        res.json(properties);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/properties/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id);
        if (!property) {
            return res.status(404).json({ message: 'Property not found' });
        }
        res.json(property);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/properties', upload.array('images', 5), async (req, res) => {
    try {
        const uploadedUrls = (req.files || []).map(file => `/uploads/properties/${file.filename}`);

        let amenities = req.body.amenities;
        if (typeof amenities === 'string') {
            try {
                const parsed = JSON.parse(amenities);
                amenities = Array.isArray(parsed) ? parsed : amenities.split(',');
            } catch (_) {
                amenities = amenities.split(',');
            }
            amenities = amenities.map(a => String(a).trim()).filter(Boolean);
        }

        const declarationAccepted =
            req.body.ownerDeclarationAccepted === true ||
            req.body.ownerDeclarationAccepted === 'true';

        if (!declarationAccepted) {
            return res.status(400).json({ message: 'Owner digital self-declaration is required.' });
        }

        const newProperty = new Property({
            title: req.body.title,
            type: req.body.type,
            stayType: req.body.stayType || 'long-term',
            rent: Number(req.body.rent) || 0,
            pricePerNight: Number(req.body.pricePerNight) || 0,
            deposit: Number(req.body.deposit) || 0,
            campusProximity: req.body.campusProximity,
            distanceKm: Number(req.body.distanceKm) || 0,
            description: req.body.description || '',
            amenities: amenities || ['Wi-Fi', 'Verified Safe'],
            images: uploadedUrls,
            imageUrl: uploadedUrls[0] || req.body.imageUrl || '',
            ownerName: req.body.ownerName,
            contactNumber: req.body.contactNumber,
            ownerDeclarationAccepted: true,
            isFeatured: false
        });

        const saved = await newProperty.save();
        res.status(201).json(saved);
    } catch (err) {
        console.error('MongoDB Save Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// API Endpoints: Authentication & Sessions
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email already exists.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            role: role || 'student'
        });

        await newUser.save();
        res.status(201).json({ success: true, message: 'Account created successfully!' });
    } catch (err) {
        console.error('Registration Error: ', err.message);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password.' });
        }

        req.session.user = {
            id: user._id,
            username: user.name,
            email: user.email,
            role: user.role,
            loggedIn: true
        };

        res.json({ success: true, message: 'Login successful', user: req.session.user });
    } catch (err) {
        console.error('Login Error:', err.message);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

app.get('/api/session', (req, res) => {
    if (req.session && req.session.user) {
        res.json({ loggedIn: true, user: req.session.user });
    } else {
        res.json({ loggedIn: false });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ message: 'Could not log out.' });
        }
        res.clearCookie('connect.sid');
        res.json({ success: true, message: 'Logged out successfully ' });
    });
});

// Default Single Page App Catch-All Route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'Website', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 HomeINN Server live at http://127.0.0.1:${PORT}`);
});