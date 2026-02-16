const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();

// CONFIGURATION
const PORT = 3000;
const ADMIN_PASSWORD = 'marwazaki2026';
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DATA_FILE = path.join(__dirname, 'photos.json');

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images statically
app.use('/uploads', express.static(UPLOAD_DIR));

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR);
}

// Configure Storage for Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Helper functions
const getPhotos = () => {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE));
};

const savePhotos = (photos) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(photos, null, 2));
};

// --- API ROUTES ---

// Upload Endpoint
app.post('/upload', upload.single('photo'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const photos = getPhotos();
    const newPhoto = {
        id: req.file.filename,
        url: `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`,
        uploaderName: req.body.uploaderName || 'Guest',
        timestamp: new Date().toISOString(),
        filename: req.file.filename
    };

    photos.unshift(newPhoto);
    savePhotos(photos);

    res.json({ success: true, photo: newPhoto });
});

// List Photos Endpoint
app.get('/photos', (req, res) => {
    const photos = getPhotos();
    res.json({ success: true, photos: photos });
});

// Delete Endpoint
app.delete('/photos/:id', (req, res) => {
    const { password } = req.body;
    const photoId = req.params.id;

    if (password !== ADMIN_PASSWORD) {
        return res.status(403).json({ success: false, message: 'Incorrect password' });
    }

    let photos = getPhotos();
    const photoIndex = photos.findIndex(p => p.id === photoId);

    if (photoIndex === -1) {
        return res.status(404).json({ success: false, message: 'Photo not found' });
    }

    const filePath = path.join(UPLOAD_DIR, photos[photoIndex].filename);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }

    photos.splice(photoIndex, 1);
    savePhotos(photos);

    res.json({ success: true });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ success: true, message: 'API is running' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`API routes:`);
    console.log(`  POST /upload`);
    console.log(`  GET  /photos`);
    console.log(`  DELETE /photos/:id`);
});
