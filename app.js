const express = require("express");
const session = require("express-session");
const { MongoClient, ObjectId } = require('mongodb');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const multer = require('multer');
const mongoose = require('mongoose');
const app = express();
const port = 5000;
const path = require("path");

const uri = 'mongodb://localhost:27017';
const client = new MongoClient(uri);
let db;

// Connect to MongoDB
client.connect().then(() => {
    db = client.db('hostelDB');
    console.log('Connected to MongoDB - hostelDB');
}).catch(err => {
    console.error('Failed to connect to MongoDB:', err);
});

// Connect Mongoose
mongoose.connect('mongodb://localhost:27017/hostelDB');

// Hostel Schema
const hostelSchema = new mongoose.Schema({
    hostelName: { type: String, required: true },
    hostelType: { type: String, enum: ['mixed', 'boys', 'girls', 'family'], default: 'mixed' },
    address: { type: String, required: true },
    contactNumber: { type: String, required: true },
    ownerName: { type: String },
    singleRooms: { type: Number, default: 0 },
    singleRent: { type: Number, default: 0 },
    doubleRooms: { type: Number, default: 0 },
    doubleRent: { type: Number, default: 0 },
    tripleRooms: { type: Number, default: 0 },
    tripleRent: { type: Number, default: 0 },
    dormRooms: { type: Number, default: 0 },
    dormRent: { type: Number, default: 0 },
    securityDeposit: { type: Number, required: true },
    bathroomType: { type: String, enum: ['attached', 'common', 'mixed'], default: 'common' },
    furniture: [{ type: String }],
    amenities: [{ type: String }],
    meals: [{ type: String }],
    foodType: { type: String, enum: ['veg', 'non-veg', 'both', 'no-food'], default: 'both' },
    messTimings: { type: String },
    laundryService: { type: String, enum: ['free', 'paid', 'self', 'none'], default: 'self' },
    waterType: { type: String, enum: ['ro', 'filtered', 'mineral', 'tap'], default: 'filtered' },
    cleaningFrequency: { type: String, enum: ['daily', 'alternate', 'weekly', 'monthly', 'self'], default: 'weekly' },
    security: [{ type: String }],
    entryTiming: { type: String, default: '6 AM - 11 PM' },
    noticePeriod: { type: Number, default: 30 },
    guestPolicy: { type: String, enum: ['allowed', 'limited', 'not-allowed', 'family-only'], default: 'limited' },
    outsideFood: { type: String, enum: ['allowed', 'limited', 'not-allowed', 'common-area-only'], default: 'allowed' },
    prohibited: [{ type: String }],
    specialRules: { type: String },
    paymentModes: [{ type: String }],
    paymentDueDate: { type: Number, min: 1, max: 31, default: 1 },
    lateFee: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const Hostel = mongoose.model('Hostel', hostelSchema);

// Set EJS as the view engine
app.set("view engine", "ejs");

// Define the directory where EJS files are located
app.set("views", path.join(__dirname, "views"));

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, "public")));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './public/images/') // Save to public/images directory
    },
    filename: function (req, file, cb) {
        // Generate unique filename with original extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'hostel-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: function (req, file, cb) {
        // Check file type
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'kitturoyal@gmail.com',
        pass: 'frza cace mbqs scdu'
    }
});

// Alternative email configuration for other providers
// const transporter = nodemailer.createTransporter({
//     host: 'smtp.gmail.com',
//     port: 587,
//     secure: false,
//     auth: {
//         user: 'your-email@gmail.com',
//         pass: 'your-app-password'
//     }
// });

// Email verification functions
function generateVerificationToken() {
    return crypto.randomBytes(32).toString('hex');
}

async function sendVerificationEmail(email, token, username, userType = 'user') {
    const baseUrl = 'http://localhost:5000';
    const verificationUrl = `${baseUrl}/verify-email?token=${token}&email=${email}&type=${userType}`;

    const isOwner = userType === 'owner';
    const welcomeText = isOwner ? 'Welcome to HostelSpot Owner Portal!' : 'Welcome to HostelSpot!';
    const greeting = isOwner ? `Hi ${username},` : `Hi ${username},`;
    const registrationText = isOwner ?
        'Thank you for registering as a Hostel Owner with HostelSpot! To complete your owner account setup and start listing your hostels, please verify your email address by clicking the button below:' :
        'Thank you for registering with HostelSpot! To complete your registration, please verify your email address by clicking the button below:';

    const mailOptions = {
        from: 'hostelspot059@gmail.com',
        to: email,
        subject: `Verify Your Email - HostelSpot ${isOwner ? 'Owner ' : ''}Registration`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #8B4513, #D2691E); padding: 20px; text-align: center;">
                    <h1 style="color: white; margin: 0;">${welcomeText}</h1>
                    ${isOwner ? '<p style="color: white; margin: 5px 0 0 0; font-size: 14px;">Hostel Owner Portal</p>' : ''}
                </div>
                <div style="padding: 20px; background-color: #f9f9f9;">
                    <h2 style="color: #8B4513;">${greeting}</h2>
                    <p>${registrationText}</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="${verificationUrl}" 
                           style="background: linear-gradient(135deg, #8B4513, #D2691E); 
                                  color: white; 
                                  padding: 12px 30px; 
                                  text-decoration: none; 
                                  border-radius: 8px; 
                                  font-weight: bold;
                                  display: inline-block;">
                            Verify Email Address
                        </a>
                    </div>
                    
                    <p>If the button doesn't work, copy and paste this link into your browser:</p>
                    <p style="color: #666; word-break: break-all;">${verificationUrl}</p>
                    
                    ${isOwner ?
                '<div style="background-color: #fff; padding: 15px; border-left: 4px solid #8B4513; margin: 20px 0;"><strong>Next Steps After Verification:</strong><ul><li>Access your owner dashboard</li><li>Add your first hostel listing</li><li>Start receiving inquiries from users</li><li>Manage your hostel properties</li></ul></div>' :
                ''
            }
                    
                    <p style="color: #666; font-size: 14px; margin-top: 30px;">
                        This verification link will expire in 24 hours. If you didn't create an account with HostelSpot, please ignore this email.
                    </p>
                </div>
                <div style="background-color: #8B4513; padding: 15px; text-align: center;">
                    <p style="color: white; margin: 0; font-size: 14px;">© 2024 HostelSpot. All rights reserved.</p>
                </div>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Verification email sent to ${userType}:`, email);
        return true;
    } catch (error) {
        console.error(`Error sending ${userType} verification email:`, error);
        return false;
    }
}

// Session configuration
app.use(session({
    secret: 'hostel-spot-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// Middleware to make session data available to all templates
app.use((req, res, next) => {
    res.locals.authenticated = req.session ? req.session.authenticated : false;
    res.locals.username = req.session ? req.session.username : null;
    res.locals.userType = req.session ? req.session.userType : null;
    res.locals.userId = req.session ? req.session.userId : null;
    next();
});

// Authentication middleware
function requireAuth(req, res, next) {
    if (req.session && req.session.authenticated) {
        return next();
    } else {
        return res.redirect('/login');
    }
}


// Public routes (accessible without login)
app.get("/", (req, res) => {
    // If user is already authenticated, redirect to appropriate dashboard
    if (req.session && req.session.authenticated) {
        if (req.session.userType === 'owner') {
            return res.redirect('/owner');
        } else {
            return res.redirect('/dashboard');
        }
    }
    res.render("index");
});

app.get("/home", (req, res) => {
    // If user is already authenticated, redirect to appropriate dashboard
    if (req.session && req.session.authenticated) {
        if (req.session.userType === 'owner') {
            return res.redirect('/owner');
        } else {
            return res.redirect('/dashboard');
        }
    }
    res.render("index");
});

app.get("/index", (req, res) => {
    // If user is already authenticated, redirect to appropriate dashboard
    if (req.session && req.session.authenticated) {
        if (req.session.userType === 'owner') {
            return res.redirect('/owner');
        } else {
            return res.redirect('/dashboard');
        }
    }
    res.render("index");
});

app.get("/login", (req, res) => {
    if (req.session && req.session.authenticated) {
        return res.redirect('/dashboard');
    }
    res.render("auth/login", { error: null });
});

app.get("/signUp", (req, res) => {
    res.render("auth/signUp", { error: null });
});

app.get("/register", (req, res) => {
    res.render("auth/register", { error: null });
});

// Login POST route
app.post("/login", async (req, res) => {
    const { username, password } = req.body;

    try {
        // Validate input
        if (!username || !password) {
            return res.render("auth/login", { error: "Please enter both username and password" });
        }

        // Check in all collections - try multiple field combinations
        const loginCollection = db.collection('logincollections');
        const signupCollection = db.collection('signupcollections');
        const ownerCollection = db.collection('ownercollections');

        let user = null;
        let userType = null;

        // Search by username in loginCollection (old system - considered verified)
        user = await loginCollection.findOne({
            username: username,
            password: password
        });
        if (user) {
            userType = 'regular';
            // Old system users are considered verified
        }

        if (!user) {
            // Search by email in loginCollection (old system - considered verified)
            user = await loginCollection.findOne({
                email: username,
                password: password
            });
            if (user) {
                userType = 'regular';
                // Old system users are considered verified
            }
        }

        if (!user) {
            // Check signupcollections by username (old system - considered verified)
            user = await signupCollection.findOne({
                username: username,
                password: password
            });
            if (user) {
                userType = 'user';
                // Old system users are considered verified
            }
        }

        if (!user) {
            // Check signupcollections by email (old system - considered verified)
            user = await signupCollection.findOne({
                email: username,
                password: password
            });
            if (user) {
                userType = 'user';
                // Old system users are considered verified
            }
        }

        if (!user) {
            // Check ownercollections by username (old system without email verification)
            user = await ownerCollection.findOne({
                username: username,
                password: password,
                emailVerificationToken: { $exists: false } // Old owner system
            });
            if (user) {
                userType = 'owner';
                // Old system owners are considered verified
            }
        }

        if (!user) {
            // Check ownercollections by email (old system without email verification)
            user = await ownerCollection.findOne({
                email: username,
                password: password,
                emailVerificationToken: { $exists: false } // Old owner system
            });
            if (user) {
                userType = 'owner';
                // Old system owners are considered verified
            }
        }

        // Check for new owners with email verification and hashed passwords
        if (!user) {
            const newOwner = await ownerCollection.findOne({
                $or: [
                    { username: username },
                    { email: username }
                ],
                emailVerificationToken: { $exists: true } // New owner system
            });

            if (newOwner) {
                // STRICT: Check if email is verified - REQUIRED for new owner system
                if (!newOwner.isEmailVerified) {
                    return res.render("auth/login", {
                        error: "Please verify your email address before logging in. Check your email for verification instructions.",
                        showResendLink: true,
                        email: newOwner.email
                    });
                }

                // Verify password using bcrypt
                const passwordMatch = await bcrypt.compare(password, newOwner.password);
                if (passwordMatch) {
                    user = newOwner;
                    userType = 'owner';
                } else {
                    // Password doesn't match - don't proceed
                    console.log("Owner password mismatch for:", newOwner.email);
                }
            }
        }

        // Check new users collection (with email verification and password hashing)
        if (!user) {
            // Find user by username or email in the new users collection
            const newUser = await db.collection('users').findOne({
                $or: [
                    { username: username },
                    { email: username }
                ]
            });

            if (newUser) {
                // STRICT: Check if email is verified - REQUIRED for new user system
                if (!newUser.isEmailVerified) {
                    return res.render("auth/login", {
                        error: "Please verify your email address before logging in. Check your email for verification instructions.",
                        showResendLink: true,
                        email: newUser.email
                    });
                }

                // Verify password using bcrypt
                const passwordMatch = await bcrypt.compare(password, newUser.password);
                if (passwordMatch) {
                    user = newUser;
                    userType = 'user';
                } else {
                    // Password doesn't match - don't proceed
                    console.log("User password mismatch for:", newUser.email);
                }
            }
        }

        if (user) {
            // FINAL SECURITY CHECK: Ensure new system users are verified
            if (user.hasOwnProperty('isEmailVerified') && !user.isEmailVerified) {
                return res.render("auth/login", {
                    error: "Email verification required. Please verify your email address before logging in.",
                    showResendLink: true,
                    email: user.email
                });
            }

            // User found and verified - create session based on user type
            req.session.authenticated = true;
            req.session.username = user.username || user.email;
            req.session.userId = user._id;
            req.session.userType = userType;

            if (userType === 'owner') {
                req.session.userDetails = {
                    username: user.username,
                    email: user.email,
                    fullName: user.fullName,
                    phone: user.phone,
                    city: user.city
                };
                console.log(`Owner ${user.username || user.email} logged in successfully`);
                res.redirect('/owner');
            } else {
                req.session.userDetails = {
                    username: user.username,
                    email: user.email,
                    name: user.name || user.username
                };
                console.log(`User ${user.username || user.email} logged in successfully`);

                // Update existing inquiries to link with this user account (migration for old data)
                try {
                    const migrationResult = await db.collection('inquiries').updateMany(
                        {
                            userEmail: user.username || user.email,
                            $or: [
                                { userId: { $exists: false } },
                                { userId: null }
                            ]
                        },
                        {
                            $set: {
                                userId: user._id.toString(),
                                userSessionEmail: user.username || user.email
                            }
                        }
                    );
                    if (migrationResult.modifiedCount > 0) {
                        console.log(`Linked ${migrationResult.modifiedCount} existing inquiries to user ${user.username || user.email}`);
                    }
                } catch (migrationError) {
                    console.log('Migration note: Could not update old inquiries for user:', migrationError.message);
                }

                res.redirect('/dashboard');
            }
        } else {
            res.render("auth/login", { error: "Invalid username or password. Please check your credentials." });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.render("auth/login", { error: "Database error. Please try again later." });
    }
});

// Signup POST route
app.post("/signUp", async (req, res) => {
    const { username, email, password, confirmPassword } = req.body;

    try {
        // Check if passwords match
        if (password !== confirmPassword) {
            return res.render("auth/register", { error: "Passwords do not match" });
        }

        // Check if user already exists in both collections
        const loginCollection = db.collection('logincollections');
        const signupCollection = db.collection('signupcollections');

        const existingUserByUsername = await loginCollection.findOne({ username: username }) ||
            await signupCollection.findOne({ username: username });

        if (existingUserByUsername) {
            return res.render("auth/register", { error: "Username already exists" });
        }

        // Check if email already exists
        const existingUserByEmail = await loginCollection.findOne({ email: email }) ||
            await signupCollection.findOne({ email: email });

        if (existingUserByEmail) {
            return res.render("auth/register", { error: "Email already exists. Please use a different email address." });
        }

        // Create new user in signupcollections
        const newUser = {
            username: username,
            email: email,
            password: password,
            createdAt: new Date()
        };

        await signupCollection.insertOne(newUser);

        // Automatically log in the user after successful signup
        req.session.authenticated = true;
        req.session.username = username;
        res.redirect('/dashboard');

    } catch (error) {
        console.error('Signup error:', error);

        // Handle MongoDB duplicate key errors specifically
        if (error.code === 11000) {
            if (error.keyPattern && error.keyPattern.email) {
                return res.render("auth/register", { error: "Email already exists. Please use a different email address." });
            } else if (error.keyPattern && error.keyPattern.username) {
                return res.render("auth/register", { error: "Username already exists. Please choose a different username." });
            } else {
                return res.render("auth/register", { error: "User with this information already exists." });
            }
        }

        res.render("auth/register", { error: "Database error. Please try again." });
    }
});

// Register POST route for hostel owners
app.post("/register", async (req, res) => {
    const {
        fullName, email, phone, city,
        username, password, terms
    } = req.body;

    try {
        // Validate required fields
        if (!fullName || !email || !phone || !city || !username || !password) {
            return res.render("register", { error: "Please fill in all required fields" });
        }

        // Validate terms acceptance
        if (!terms) {
            return res.render("register", { error: "Please accept the Terms & Conditions to continue" });
        }

        // Get collections
        const ownerCollection = db.collection('ownercollections');
        const loginCollection = db.collection('logincollections');
        const signupCollection = db.collection('signupcollections');

        // Check if username already exists across ALL collections (including new users collection)
        const existingUserByUsername =
            await loginCollection.findOne({ username: username }) ||
            await signupCollection.findOne({ username: username }) ||
            await ownerCollection.findOne({ username: username }) ||
            await db.collection('users').findOne({ username: username });

        if (existingUserByUsername) {
            return res.render("register", { error: "Username already exists. Please choose a different username." });
        }

        // Check if email already exists across ALL collections (including new users collection)
        const existingUserByEmail =
            await loginCollection.findOne({ email: email }) ||
            await signupCollection.findOne({ email: email }) ||
            await ownerCollection.findOne({ email: email }) ||
            await db.collection('users').findOne({ email: email });

        if (existingUserByEmail) {
            return res.render("register", { error: "Email already exists. Please use a different email address." });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate email verification token
        const verificationToken = generateVerificationToken();
        const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

        // Create new owner profile
        const newOwner = {
            fullName: fullName,
            email: email,
            phone: phone,
            city: city,
            username: username,
            password: hashedPassword,
            accountType: 'owner',
            userType: 'owner',
            isEmailVerified: false,
            emailVerificationToken: verificationToken,
            tokenExpiry: tokenExpiry,
            registeredAt: new Date(),
            isVerified: false,
            hasHostels: false, // Will be updated when they add their first hostel
            status: 'active'
        };

        await ownerCollection.insertOne(newOwner);

        // Send verification email
        const emailSent = await sendVerificationEmail(email, verificationToken, username, 'owner');

        if (emailSent) {
            console.log("Owner registered successfully:", username);
            // Redirect to email verification page
            res.render('auth/email-verification', {
                email: email,
                username: username,
                userType: 'owner',
                message: 'Owner registration successful! Please check your email for verification instructions to access your owner dashboard.'
            });
        } else {
            // If email fails, still allow registration but show error
            console.log("Owner registered but email failed:", username);
            res.render('auth/email-verification', {
                email: email,
                username: username,
                userType: 'owner',
                error: 'Owner registration successful but verification email could not be sent. You can request a new verification email.',
                showResend: true
            });
        }

    } catch (error) {
        console.error('Owner registration error:', error);

        // Handle MongoDB duplicate key errors specifically
        if (error.code === 11000) {
            if (error.keyPattern && error.keyPattern.email) {
                return res.render("register", { error: "Email already exists. Please use a different email address." });
            } else if (error.keyPattern && error.keyPattern.username) {
                return res.render("register", { error: "Username already exists. Please choose a different username." });
            } else {
                return res.render("register", { error: "Owner with this information already exists." });
            }
        }

        res.render("register", { error: "Registration failed. Please try again." });
    }
});

// Register POST route for users
app.post("/register-user", async (req, res) => {
    const {
        fullName, email, phone, city,
        username, password, terms
    } = req.body;

    try {
        // Validate required fields
        if (!fullName || !email || !phone || !city || !username || !password) {
            return res.render("auth/signUp", { error: "Please fill in all required fields" });
        }

        // Validate terms acceptance
        if (!terms) {
            return res.render("auth/signUp", { error: "Please accept the Terms & Conditions to continue" });
        }

        // Check if username already exists across ALL collections (users, owners, old collections)
        const existingUserByUsername =
            await db.collection('users').findOne({ username: username }) ||
            await db.collection('ownercollections').findOne({ username: username }) ||
            await db.collection('logincollections').findOne({ username: username }) ||
            await db.collection('signupcollections').findOne({ username: username });

        if (existingUserByUsername) {
            return res.render("auth/signUp", { error: "Username already exists. Please choose a different username." });
        }

        // Check if email already exists across ALL collections
        const existingUserByEmail =
            await db.collection('users').findOne({ email: email }) ||
            await db.collection('ownercollections').findOne({ email: email }) ||
            await db.collection('logincollections').findOne({ email: email }) ||
            await db.collection('signupcollections').findOne({ email: email });

        if (existingUserByEmail) {
            return res.render("auth/signUp", { error: "Email already exists. Please use a different email address." });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate email verification token
        const verificationToken = generateVerificationToken();
        const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

        // Create new user object
        const newUser = {
            fullName: fullName,
            email: email,
            phone: phone,
            city: city,
            username: username,
            password: hashedPassword,
            userType: 'user',
            isEmailVerified: false,
            emailVerificationToken: verificationToken,
            tokenExpiry: tokenExpiry,
            createdAt: new Date(),
            isActive: true
        };

        // Insert user into database
        await db.collection('users').insertOne(newUser);

        // Send verification email
        const emailSent = await sendVerificationEmail(email, verificationToken, username);

        if (emailSent) {
            console.log("User registered successfully:", username);
            // Redirect to email verification page
            res.render('auth/email-verification', {
                email: email,
                username: username,
                message: 'Registration successful! Please check your email for verification instructions.'
            });
        } else {
            // If email fails, still allow registration but show error
            console.log("User registered but email failed:", username);
            res.render('auth/email-verification', {
                email: email,
                username: username,
                error: 'Registration successful but verification email could not be sent. You can request a new verification email.',
                showResend: true
            });
        }
    } catch (error) {
        console.error("User registration error:", error);
        res.render("auth/signUp", { error: "Registration failed. Please try again." });
    }
});

// Email verification route
app.get("/verify-email", async (req, res) => {
    const { token, email, type } = req.query;

    try {
        if (!token || !email) {
            return res.render('auth/verification-result', {
                success: false,
                message: 'Invalid verification link. Missing token or email.'
            });
        }

        let user = null;
        let collectionName = '';
        let isOwner = type === 'owner';

        if (isOwner) {
            // Check in owner collection
            user = await db.collection('ownercollections').findOne({
                email: email,
                emailVerificationToken: token,
                tokenExpiry: { $gt: new Date() } // Token not expired
            });
            collectionName = 'ownercollections';
        } else {
            // Check in users collection
            user = await db.collection('users').findOne({
                email: email,
                emailVerificationToken: token,
                tokenExpiry: { $gt: new Date() } // Token not expired
            });
            collectionName = 'users';
        }

        if (!user) {
            return res.render('auth/verification-result', {
                success: false,
                message: 'Invalid or expired verification link. Please request a new verification email.'
            });
        }

        if (user.isEmailVerified) {
            return res.render('auth/verification-result', {
                success: true,
                message: `Your email is already verified. You can now login to your ${isOwner ? 'owner ' : ''}account.`,
                showLogin: true
            });
        }

        // Update user as verified
        await db.collection(collectionName).updateOne(
            { email: email, emailVerificationToken: token },
            {
                $set: { isEmailVerified: true },
                $unset: { emailVerificationToken: "", tokenExpiry: "" }
            }
        );

        console.log(`Email verified successfully for ${isOwner ? 'owner' : 'user'}:`, email);
        res.render('auth/verification-result', {
            success: true,
            message: `Email verified successfully! You can now login to your ${isOwner ? 'owner dashboard' : 'account'}.`,
            showLogin: true
        });

    } catch (error) {
        console.error("Email verification error:", error);
        res.render('auth/verification-result', {
            success: false,
            message: 'Verification failed. Please try again or contact support.'
        });
    }
});

// Resend verification email route
app.post("/resend-verification", async (req, res) => {
    const { email } = req.body;

    try {
        if (!email) {
            return res.render('auth/email-verification', {
                email: email,
                error: 'Email address is required.'
            });
        }

        // Find user by email in both collections
        let user = await db.collection('users').findOne({ email: email });
        let userType = 'user';
        let collectionName = 'users';

        if (!user) {
            user = await db.collection('ownercollections').findOne({ email: email });
            if (user) {
                userType = 'owner';
                collectionName = 'ownercollections';
            }
        }

        if (!user) {
            return res.render('auth/email-verification', {
                email: email,
                error: 'No account found with this email address.'
            });
        }

        if (user.isEmailVerified) {
            return res.render('auth/email-verification', {
                email: email,
                message: `Your email is already verified. You can now login to your ${userType === 'owner' ? 'owner ' : ''}account.`,
                showLogin: true
            });
        }

        // Generate new verification token
        const verificationToken = generateVerificationToken();
        const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

        // Update user with new token
        await db.collection(collectionName).updateOne(
            { email: email },
            {
                $set: {
                    emailVerificationToken: verificationToken,
                    tokenExpiry: tokenExpiry
                }
            }
        );

        // Send verification email
        const emailSent = await sendVerificationEmail(email, verificationToken, user.username, userType);

        if (emailSent) {
            res.render('auth/email-verification', {
                email: email,
                username: user.username,
                message: 'Verification email sent successfully! Please check your email.'
            });
        } else {
            res.render('auth/email-verification', {
                email: email,
                username: user.username,
                error: 'Failed to send verification email. Please try again later.',
                showResend: true
            });
        }

    } catch (error) {
        console.error("Resend verification error:", error);
        res.render('auth/email-verification', {
            email: email,
            error: 'Failed to resend verification email. Please try again.'
        });
    }
});

// Logout route
app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.log(err);
        }
        res.redirect('/login');
    });
});

// Dashboard route (protected)
app.get("/dashboard", requireAuth, (req, res) => {
    res.render("index", { username: req.session.username });
});

// Protected routes (require authentication)
app.get("/index1", requireAuth, (req, res) => {
    res.render("index", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

app.get("/search_hostels", requireAuth, (req, res) => {
    res.render("user/search_hostels", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

app.get("/contact", requireAuth, (req, res) => {
    res.render("contact", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

// USER ROUTES - New organized structure
app.get("/user/dashboard", requireAuth, (req, res) => {
    res.render("user/dashboard", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

app.get("/user/search", requireAuth, async (req, res) => {
    try {
        // Fetch only active hostels from database (exclude deleted ones)
        const hostels = await db.collection('hostels').find({
            status: { $ne: 'deleted' } // Exclude deleted hostels
        }).sort({ hostelName: 1 }).toArray();

        res.render("user/search", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostels: hostels
        });
    } catch (error) {
        console.error('Error fetching hostels for search:', error);
        res.render("user/search", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostels: []
        });
    }
});

app.get("/user/about", requireAuth, (req, res) => {
    res.render("user/about", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

app.get("/user/contact", requireAuth, (req, res) => {
    res.render("user/contact", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

app.get("/user/book", requireAuth, (req, res) => {
    res.render("user/book", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

// Legacy user routes for backward compatibility
app.get("/search_hostels", requireAuth, (req, res) => {
    res.redirect("/user/search");
});

app.get("/about", requireAuth, (req, res) => {
    res.redirect("/user/about");
});

app.get("/contact", requireAuth, (req, res) => {
    res.redirect("/user/contact");
});

app.get("/book", requireAuth, (req, res) => {
    res.redirect("/user/book");
});

// Main index routes
app.get("/index1", requireAuth, (req, res) => {
    if (req.session.userType === 'owner') {
        res.redirect("/owner");
    } else {
        res.redirect("/user/dashboard");
    }
});

app.get("/dashboard", requireAuth, (req, res) => {
    if (req.session.userType === 'owner') {
        res.redirect("/owner");
    } else {
        res.redirect("/user/dashboard");
    }
});

// OWNER ROUTES - New organized structure
app.get("/owner", requireAuth, async (req, res) => {
    try {
        // Get all hostels for this owner to calculate statistics
        const hostels = await db.collection('hostels').find({
            ownerId: req.session.userId,
            status: { $ne: 'deleted' }
        }).sort({ createdAt: -1 }).toArray();

        // Calculate statistics
        const totalHostels = hostels.length;
        const activeHostels = hostels.filter(h => h.status === 'active').length;
        const totalViews = hostels.reduce((sum, h) => sum + (h.analytics?.views || 0), 0);
        const totalInquiries = hostels.reduce((sum, h) => sum + (h.analytics?.inquiries || 0), 0);

        res.render("owner/dashboard", {
            userDetails: req.session.userDetails,
            username: req.session.username,
            stats: {
                totalHostels,
                activeHostels,
                totalViews,
                totalInquiries
            }
        });
    } catch (error) {
        console.error('Error fetching owner stats:', error);
        res.render("owner/dashboard", {
            userDetails: req.session.userDetails,
            username: req.session.username,
            stats: {
                totalHostels: 0,
                activeHostels: 0,
                totalViews: 0,
                totalInquiries: 0
            }
        });
    }
});

// New organized owner routes
app.get("/owner/dashboard", requireAuth, async (req, res) => {
    // Redirect to main owner route
    res.redirect("/owner");
});

app.get("/owner/add-hostel", requireAuth, async (req, res) => {
    try {
        const editId = req.query.edit;
        let hostel = null;

        // If editing, fetch existing hostel data
        if (editId && ObjectId.isValid(editId)) {
            hostel = await db.collection('hostels').findOne({
                _id: new ObjectId(editId),
                ownerId: req.session.userId // Ensure owner can only edit their own hostels
            });
        }

        res.render("owner/add-hostel", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostel: hostel, // Pass hostel data for editing or null for new hostel
            isEditing: !!hostel // Boolean flag to indicate if we're editing
        });
    } catch (error) {
        console.error('Error loading add hostel page:', error);
        res.render("owner/add-hostel", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostel: null,
            isEditing: false
        });
    }
});

app.get("/owner/my-hostels", requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.redirect('/user/dashboard');
        }

        // Get all hostels for this owner
        const hostels = await db.collection('hostels').find({
            ownerId: req.session.userId,
            status: { $ne: 'deleted' }
        }).sort({ createdAt: -1 }).toArray();

        // Calculate statistics
        const totalHostels = hostels.length;
        const activeHostels = hostels.filter(h => h.status === 'active').length;
        const totalRooms = hostels.reduce((sum, h) => sum + (h.totalRooms || 0), 0);
        const avgRating = hostels.length > 0 ?
            hostels.reduce((sum, h) => sum + (h.rating?.average || 0), 0) / hostels.length : 0;

        // Get total views and inquiries
        const totalViews = hostels.reduce((sum, h) => sum + (h.analytics?.views || 0), 0);
        const totalInquiries = hostels.reduce((sum, h) => sum + (h.analytics?.inquiries || 0), 0);

        res.render("owner/my-hostels", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostels: hostels,
            stats: {
                totalHostels,
                activeHostels,
                totalRooms,
                avgRating: avgRating.toFixed(1),
                totalViews,
                totalInquiries
            }
        });
    } catch (error) {
        console.error('Error fetching owner hostels:', error);
        res.render("owner/my-hostels", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostels: [],
            stats: {
                totalHostels: 0,
                activeHostels: 0,
                totalRooms: 0,
                avgRating: 0,
                totalViews: 0,
                totalInquiries: 0
            }
        });
    }
});

app.get("/owner/hostel/:id", requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.redirect('/user/dashboard');
        }

        const hostelId = req.params.id;

        // Validate ObjectId
        if (!ObjectId.isValid(hostelId)) {
            return res.status(400).render('error', {
                message: 'Invalid hostel ID format.'
            });
        }

        // Fetch hostel details
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId // Ensure owner can only see their own hostels
        });

        if (!hostel) {
            return res.status(404).render('error', {
                message: 'Hostel not found or you do not have permission to view it.'
            });
        }

        // Fetch recent bookings (if you have a bookings collection)
        let recentBookings = [];
        try {
            // You can uncomment this if you have a bookings collection
            // recentBookings = await db.collection('bookings').find({
            //     hostelId: hostelId
            // }).sort({ createdAt: -1 }).limit(5).toArray();
        } catch (err) {
            console.log('No bookings collection or error fetching bookings:', err.message);
        }

        res.render("owner/hostel-details", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostel: hostel,
            recentBookings: recentBookings
        });
    } catch (error) {
        console.error('Error fetching hostel details:', error);
        res.status(500).render('error', {
            message: 'Error loading hostel details.'
        });
    }
});

// Legacy routes for backward compatibility
app.get("/addHostel", requireAuth, (req, res) => {
    res.redirect("/owner/add-hostel");
});

app.get("/myHostels", requireAuth, (req, res) => {
    res.redirect("/owner/my-hostels");
});

app.get("/hostelDetails/:id", requireAuth, (req, res) => {
    res.redirect(`/owner/hostel/${req.params.id}`);
});

// Individual Hostel Details Page for Owners
app.get("/hostelDetails/:id", requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.redirect('/dashboard');
        }

        const hostelId = req.params.id;
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId
        });

        if (!hostel) {
            return res.redirect('/myHostels?error=Hostel not found');
        }

        // Get recent bookings/inquiries for this hostel (if collection exists)
        let recentBookings = [];
        try {
            recentBookings = await db.collection('bookings').find({
                hostelId: hostelId
            }).sort({ createdAt: -1 }).limit(10).toArray();
        } catch (bookingError) {
            console.log('Bookings collection not found, skipping booking data');
        }

        res.render("owner/hostel-details", {
            username: req.session.username,
            userDetails: req.session.userDetails,
            userType: req.session.userType,
            hostel: hostel,
            recentBookings: recentBookings
        });
    } catch (error) {
        console.error('Error fetching hostel details:', error);
        res.redirect('/myHostels?error=Failed to load hostel details');
    }
});

app.get("/contact1", requireAuth, (req, res) => {
    res.render("user/contact1", {
        username: req.session.username,
        userDetails: req.session.userDetails,
        userType: req.session.userType
    });
});

// Dynamic hostel details route - handles all individual hostel pages
app.get("/hostel/:id", requireAuth, async (req, res) => {
    try {
        // Use direct MongoDB query to get all fields including roomTypes
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(req.params.id),
            status: { $ne: 'deleted' } // Only show active hostels
        });

        if (!hostel) {
            return res.status(404).render("404", {
                message: "Hostel not found",
                userType: req.session.userType,
                username: req.session.username,
                userDetails: req.session.userDetails
            });
        }

        res.render("user/hostel-details", {
            hostel: hostel,
            userType: req.session.userType,
            username: req.session.username,
            userDetails: req.session.userDetails
        });
    } catch (error) {
        console.error('Error fetching hostel details:', error);
        res.status(500).render("error", {
            message: "Error loading hostel details",
            userType: req.session.userType,
            username: req.session.username,
            userDetails: req.session.userDetails
        });
    }
});

// Redirect old hostel routes to new dynamic routes
const hostelMappings = {
    'cbit': 'CBIT Hostel',
    'elitegirls': 'Elite Girls Hostel',
    'jayaresidency': 'Jaya Residency',
    'jury': 'Jury',
    'nexin': 'Nexin Hostel',
    'ragavendra': 'Sri Raghavendra',
    'sdelight': 'S Delight',
    'smboys': 'SM Boys Hostel',
    'srisaiboys': 'Sri Sai Boys Hostel',
    'stanza': 'Stanza'
};

// Create redirect routes for backward compatibility
Object.keys(hostelMappings).forEach(route => {
    app.get(`/${route}`, requireAuth, async (req, res) => {
        try {
            const hostel = await Hostel.findOne({ hostelName: hostelMappings[route] });
            if (hostel) {
                res.redirect(`/hostel/${hostel._id}`);
            } else {
                res.status(404).render("404", {
                    message: "Hostel not found",
                    userType: req.session.userType,
                    username: req.session.username,
                    userDetails: req.session.userDetails
                });
            }
        } catch (error) {
            console.error('Error redirecting to hostel:', error);
            res.status(500).render("error", {
                message: "Error loading hostel",
                userType: req.session.userType,
                username: req.session.username,
                userDetails: req.session.userDetails
            });
        }
    });
});

// Booking and payment routes removed - replaced by inquiry system

app.use(express.urlencoded({ extended: true })); // already suggested

// Contact Form Submission Route
app.post("/submit-contact", upload.none(), async (req, res) => {
    try {
        const { name, email, subject, message } = req.body;

        // Validate required fields
        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields (Name, Email, and Message).'
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }

        // Create contact submission object
        const contactSubmission = {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject ? subject.trim() : 'General Inquiry',
            message: message.trim(),
            submittedAt: new Date(),
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('User-Agent')
        };

        // Save to MongoDB
        try {
            const contactsCollection = db.collection('contact');
            const result = await contactsCollection.insertOne(contactSubmission);
            console.log('Contact submission saved to database:', result.insertedId);
        } catch (dbError) {
            console.error('Database error:', dbError);
            // Continue with email sending even if database fails
        }

        // Send email to hostelspot059@gmail.com
        const mailOptions = {
            from: `"HostelSpot Contact Form" <hostelspot059@gmail.com>`,
            to: 'hostelspot059@gmail.com',
            subject: `New Contact Form Submission: ${contactSubmission.subject}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">
                        New Contact Form Submission
                    </h2>
                    
                    <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #2c3e50; margin-top: 0;">Contact Details:</h3>
                        <p><strong>Name:</strong> ${contactSubmission.name}</p>
                        <p><strong>Email:</strong> ${contactSubmission.email}</p>
                        <p><strong>Subject:</strong> ${contactSubmission.subject}</p>
                        <p><strong>Submitted:</strong> ${contactSubmission.submittedAt.toLocaleString()}</p>
                    </div>
                    
                    <div style="background-color: #ffffff; padding: 20px; border: 1px solid #dee2e6; border-radius: 5px;">
                        <h3 style="color: #2c3e50; margin-top: 0;">Message:</h3>
                        <p style="white-space: pre-wrap; line-height: 1.6;">${contactSubmission.message}</p>
                    </div>
                    
                    <div style="margin-top: 20px; padding: 15px; background-color: #e8f4f8; border-radius: 5px; font-size: 12px; color: #666;">
                        <p><strong>Technical Info:</strong></p>
                        <p>IP Address: ${contactSubmission.ipAddress}</p>
                        <p>User Agent: ${contactSubmission.userAgent}</p>
                    </div>
                </div>
            `,
            // Also send plain text version
            text: `
New Contact Form Submission

Name: ${contactSubmission.name}
Email: ${contactSubmission.email}
Subject: ${contactSubmission.subject}
Submitted: ${contactSubmission.submittedAt.toLocaleString()}

Message:
${contactSubmission.message}

Technical Info:
IP Address: ${contactSubmission.ipAddress}
User Agent: ${contactSubmission.userAgent}
            `
        };

        // Send email
        try {
            // Check if email is properly configured
            if (transporter.options.auth.pass === 'your-app-password') {
                console.log('Email not configured - skipping email notification');
                // Return success without email
                return res.json({
                    success: true,
                    message: 'Thank you for your message! We have received your inquiry and will get back to you soon. (Email notifications will be enabled once configured)'
                });
            } else {
                await transporter.sendMail(mailOptions);
                console.log('Contact form email sent successfully');
            }
        } catch (emailError) {
            console.error('Email sending error:', emailError);
            // Return success with warning if email fails but data is saved
            return res.json({
                success: true,
                message: 'Thank you for your message! We have received your inquiry and will get back to you soon. (Email notification failed but your message is saved)',
                warning: true
            });
        }

        // Success response
        res.json({
            success: true,
            message: 'Thank you for your message! We have received your inquiry and will get back to you soon.'
        });

    } catch (error) {
        console.error('Contact form error:', error);
        res.status(500).json({
            success: false,
            message: 'Something went wrong. Please try again later or contact us directly.'
        });
    }
});

// Comprehensive Hostel Submission Route
app.post('/submit_hostel_info', requireAuth, upload.array('photos', 10), async (req, res) => {
    try {
        console.log('Received hostel submission:', req.body);

        // Extract form data
        const {
            hostelName, hostelType, address, contactNumber, ownerName,
            singleRooms, singleRent, doubleRooms, doubleRent,
            tripleRooms, tripleRent, dormRooms, dormRent,
            securityDeposit, bathroomType, furniture,
            meals, foodType, messTimings, laundryService, waterType, cleaningFrequency,
            amenities, security, entryTiming, noticePeriod, guestPolicy, outsideFood,
            prohibited, specialRules, paymentModes, paymentDueDate, lateFee
        } = req.body;

        // Process uploaded files
        const photoFilenames = req.files ? req.files.map(file => file.filename) : [];

        // Helper function to ensure array format
        const ensureArray = (value) => {
            if (!value) return [];
            return Array.isArray(value) ? value : [value];
        };

        // Helper function to safely parse integer
        const safeParseInt = (value, defaultValue = 0) => {
            const parsed = parseInt(value);
            return isNaN(parsed) ? defaultValue : parsed;
        };

        // Calculate room statistics
        const roomCounts = {
            single: safeParseInt(singleRooms),
            double: safeParseInt(doubleRooms),
            triple: safeParseInt(tripleRooms),
            dorm: safeParseInt(dormRooms)
        };

        const roomRents = {
            single: safeParseInt(singleRent),
            double: safeParseInt(doubleRent),
            triple: safeParseInt(tripleRent),
            dorm: safeParseInt(dormRent)
        };

        const totalRooms = Object.values(roomCounts).reduce((sum, count) => sum + count, 0);

        // Calculate price range
        const availableRents = Object.values(roomRents).filter(rent => rent > 0);
        const priceRange = availableRents.length > 0 ? {
            min: Math.min(...availableRents),
            max: Math.max(...availableRents)
        } : { min: 0, max: 0 };

        // Create comprehensive hostel document
        const hostelData = {
            // Basic Information
            hostelName: hostelName?.trim(),
            hostelType: hostelType || 'mixed',
            address: address?.trim(),
            contactNumber: contactNumber?.trim(),
            ownerName: ownerName?.trim(),
            photos: photoFilenames,

            // Owner Information
            ownerId: req.session.userId,
            ownerUsername: req.session.username,
            ownerDetails: req.session.userDetails,

            // Rooms & Pricing
            roomTypes: {
                single: {
                    available: roomCounts.single,
                    rent: roomRents.single,
                    occupied: 0
                },
                double: {
                    available: roomCounts.double,
                    rent: roomRents.double,
                    occupied: 0
                },
                triple: {
                    available: roomCounts.triple,
                    rent: roomRents.triple,
                    occupied: 0
                },
                dorm: {
                    available: roomCounts.dorm,
                    rent: roomRents.dorm,
                    occupied: 0
                }
            },

            // Room Summary
            totalRooms: totalRooms,
            availableRooms: totalRooms,
            priceRange: priceRange,
            securityDeposit: safeParseInt(securityDeposit),
            bathroomType: bathroomType || 'attached',
            furniture: ensureArray(furniture),

            // Food & Services
            foodServices: {
                meals: ensureArray(meals),
                foodType: foodType || 'veg',
                messTimings: messTimings?.trim() || '',
                laundryService: laundryService || 'free',
                waterType: waterType || 'ro',
                cleaningFrequency: cleaningFrequency || 'daily'
            },

            // Amenities & Facilities
            amenities: ensureArray(amenities),

            // Safety & Security
            security: ensureArray(security),

            // Rules & Policies
            policies: {
                entryTiming: entryTiming?.trim() || '6 AM - 11 PM',
                noticePeriod: safeParseInt(noticePeriod, 30),
                guestPolicy: guestPolicy || 'allowed',
                outsideFood: outsideFood || 'allowed',
                prohibited: ensureArray(prohibited),
                specialRules: specialRules?.trim() || ''
            },

            // Payment Information
            payment: {
                modes: ensureArray(paymentModes),
                dueDate: safeParseInt(paymentDueDate, 1),
                lateFee: safeParseInt(lateFee, 0)
            },

            // Metadata and Status
            status: 'active',
            verified: false,
            featured: false,
            rating: {
                average: 0,
                count: 0,
                breakdown: {
                    5: 0, 4: 0, 3: 0, 2: 0, 1: 0
                }
            },

            // Reviews and feedback
            reviews: [],
            bookings: [],

            // Search and filter optimization
            searchTags: [
                hostelType,
                ...ensureArray(amenities),
                ...ensureArray(meals),
                foodType,
                bathroomType,
                ...ensureArray(security)
            ].filter(Boolean).map(tag => tag.toLowerCase()),

            // Location data
            location: {
                address: address?.trim(),
                city: req.session.userDetails?.city || '',
                // coordinates: [longitude, latitude] // Add if you have GPS coordinates
                landmarks: [] // Can be extracted from address later
            },

            // Analytics
            analytics: {
                views: 0,
                inquiries: 0,
                bookings: 0,
                lastUpdated: new Date()
            },

            // Timestamps
            createdAt: new Date(),
            updatedAt: new Date(),
            lastActive: new Date()
        };

        // Validation
        if (!hostelName || !address || !contactNumber) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields: Hostel Name, Address, and Contact Number.'
            });
        }

        // Validate contact number format
        const phoneRegex = /^[0-9]{10}$/;
        if (!phoneRegex.test(contactNumber)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid 10-digit contact number.'
            });
        }

        // Check if at least one room type is available
        if (totalRooms === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one room type with available rooms.'
            });
        }

        // Validate that rooms with counts have rents
        for (const [type, count] of Object.entries(roomCounts)) {
            if (count > 0 && roomRents[type] === 0) {
                return res.status(400).json({
                    success: false,
                    message: `Please enter rent amount for ${type} sharing rooms.`
                });
            }
        }

        // Check for duplicate hostel names by the same owner
        const existingHostel = await db.collection('hostels').findOne({
            hostelName: hostelName.trim(),
            ownerId: req.session.userId,
            status: { $ne: 'deleted' }
        });

        if (existingHostel) {
            return res.status(400).json({
                success: false,
                message: 'You already have a hostel with this name. Please choose a different name.'
            });
        }

        // Insert into MongoDB
        const result = await db.collection('hostels').insertOne(hostelData);
        console.log('Hostel data saved to database:', result.insertedId);

        // Update owner's profile to mark they have hostels
        try {
            const ownerCollection = db.collection('ownercollections');
            await ownerCollection.updateOne(
                { _id: new ObjectId(req.session.userId) },
                {
                    $set: {
                        hasHostels: true,
                        lastHostelAdded: new Date(),
                        totalHostels: await db.collection('hostels').countDocuments({
                            ownerId: req.session.userId,
                            status: 'active'
                        })
                    }
                }
            );
        } catch (updateError) {
            console.log('Note: Could not update owner profile, but hostel was saved successfully');
        }

        // Log successful hostel creation
        console.log(`New hostel "${hostelName}" added by owner: ${req.session.username}`);

        // Send success response
        res.json({
            success: true,
            message: 'Hostel added successfully! Your listing is now live and visible to potential guests.',
            hostelId: result.insertedId,
            hostelName: hostelName,
            totalRooms: totalRooms,
            priceRange: priceRange
        });

    } catch (error) {
        console.error('Error saving hostel data:', error);

        // Handle specific MongoDB errors
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'A hostel with similar details already exists. Please check your information.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Something went wrong while adding your hostel. Please try again later.'
        });
    }
});

// Update Hostel Route
app.put('/updateHostel/:id', requireAuth, upload.array('photos', 10), async (req, res) => {
    try {
        console.log('Received hostel update:', req.body);

        const hostelId = req.params.id;

        // Validate ObjectId
        if (!ObjectId.isValid(hostelId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid hostel ID format.'
            });
        }

        // Check if hostel exists and belongs to the current owner
        const existingHostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId // Ensure owner can only update their own hostels
        });

        if (!existingHostel) {
            return res.status(404).json({
                success: false,
                message: 'Hostel not found or you do not have permission to edit it.'
            });
        }

        // Extract form data (same as POST route)
        const {
            hostelName, hostelType, address, contactNumber, ownerName,
            singleRooms, singleRent, doubleRooms, doubleRent,
            tripleRooms, tripleRent, dormRooms, dormRent,
            securityDeposit, bathroomType, furniture,
            meals, foodType, messTimings, laundryService, waterType, cleaningFrequency,
            amenities, security, entryTiming, noticePeriod, guestPolicy, outsideFood,
            prohibited, specialRules, paymentModes, paymentDueDate, lateFee
        } = req.body;

        // Process uploaded files
        const newPhotoFilenames = req.files ? req.files.map(file => file.filename) : [];

        // Keep existing photos if no new ones uploaded
        const photoFilenames = newPhotoFilenames.length > 0 ? newPhotoFilenames : existingHostel.photos;

        // Helper functions (same as POST route)
        const ensureArray = (value) => {
            if (!value) return [];
            return Array.isArray(value) ? value : [value];
        };

        const safeParseInt = (value, defaultValue = 0) => {
            const parsed = parseInt(value);
            return isNaN(parsed) ? defaultValue : parsed;
        };

        // Calculate room statistics (same as POST route)
        const roomCounts = {
            single: safeParseInt(singleRooms),
            double: safeParseInt(doubleRooms),
            triple: safeParseInt(tripleRooms),
            dorm: safeParseInt(dormRooms)
        };

        const roomRents = {
            single: safeParseInt(singleRent),
            double: safeParseInt(doubleRent),
            triple: safeParseInt(tripleRent),
            dorm: safeParseInt(dormRent)
        };

        const totalRooms = Object.values(roomCounts).reduce((sum, count) => sum + count, 0);

        // Calculate price range
        const availableRents = Object.values(roomRents).filter(rent => rent > 0);
        const priceRange = availableRents.length > 0 ? {
            min: Math.min(...availableRents),
            max: Math.max(...availableRents)
        } : { min: 0, max: 0 };

        // Create update data (preserve original creation data)
        const updateData = {
            // Basic Information
            hostelName: hostelName?.trim(),
            hostelType: hostelType || 'mixed',
            address: address?.trim(),
            contactNumber: contactNumber?.trim(),
            ownerName: ownerName?.trim(),
            photos: photoFilenames,

            // Rooms & Pricing
            roomTypes: {
                single: {
                    available: roomCounts.single,
                    rent: roomRents.single,
                    occupied: existingHostel.roomTypes?.single?.occupied || 0
                },
                double: {
                    available: roomCounts.double,
                    rent: roomRents.double,
                    occupied: existingHostel.roomTypes?.double?.occupied || 0
                },
                triple: {
                    available: roomCounts.triple,
                    rent: roomRents.triple,
                    occupied: existingHostel.roomTypes?.triple?.occupied || 0
                },
                dorm: {
                    available: roomCounts.dorm,
                    rent: roomRents.dorm,
                    occupied: existingHostel.roomTypes?.dorm?.occupied || 0
                }
            },

            // Room Summary
            totalRooms: totalRooms,
            availableRooms: totalRooms - (existingHostel.occupiedRooms || 0),
            priceRange: priceRange,
            securityDeposit: safeParseInt(securityDeposit),
            bathroomType: bathroomType || 'attached',
            furniture: ensureArray(furniture),

            // Food & Services
            foodServices: {
                meals: ensureArray(meals),
                foodType: foodType || 'veg',
                messTimings: messTimings?.trim() || '',
                laundryService: laundryService || 'free',
                waterType: waterType || 'ro',
                cleaningFrequency: cleaningFrequency || 'daily'
            },

            // Amenities & Facilities
            amenities: ensureArray(amenities),

            // Safety & Security
            security: ensureArray(security),

            // Rules & Policies
            policies: {
                entryTiming: entryTiming?.trim() || '6 AM - 11 PM',
                noticePeriod: safeParseInt(noticePeriod, 30),
                guestPolicy: guestPolicy || 'allowed',
                outsideFood: outsideFood || 'allowed',
                prohibited: ensureArray(prohibited),
                specialRules: specialRules?.trim() || ''
            },

            // Payment Information
            payment: {
                modes: ensureArray(paymentModes),
                dueDate: safeParseInt(paymentDueDate, 1),
                lateFee: safeParseInt(lateFee, 0)
            },

            // Search and filter optimization
            searchTags: [
                hostelType,
                ...ensureArray(amenities),
                ...ensureArray(meals),
                foodType,
                bathroomType,
                ...ensureArray(security)
            ].filter(Boolean).map(tag => tag.toLowerCase()),

            // Location data
            location: {
                address: address?.trim(),
                city: req.session.userDetails?.city || '',
                landmarks: existingHostel.location?.landmarks || []
            },

            // Update timestamps
            updatedAt: new Date(),
            lastActive: new Date()
        };

        // Validation (same as POST route)
        if (!hostelName || !address || !contactNumber) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields: Hostel Name, Address, and Contact Number.'
            });
        }

        // Validate contact number format
        const phoneRegex = /^[0-9]{10}$/;
        if (!phoneRegex.test(contactNumber)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid 10-digit contact number.'
            });
        }

        // Check if at least one room type is available
        if (totalRooms === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide at least one room type with available rooms.'
            });
        }

        // Validate that rooms with counts have rents
        for (const [type, count] of Object.entries(roomCounts)) {
            if (count > 0 && roomRents[type] === 0) {
                return res.status(400).json({
                    success: false,
                    message: `Please enter rent amount for ${type} sharing rooms.`
                });
            }
        }

        // Check for duplicate hostel names by the same owner (excluding current hostel)
        const duplicateHostel = await db.collection('hostels').findOne({
            hostelName: hostelName.trim(),
            ownerId: req.session.userId,
            _id: { $ne: new ObjectId(hostelId) },
            status: { $ne: 'deleted' }
        });

        if (duplicateHostel) {
            return res.status(400).json({
                success: false,
                message: 'You already have another hostel with this name. Please choose a different name.'
            });
        }

        // Update the hostel in MongoDB
        const result = await db.collection('hostels').updateOne(
            { _id: new ObjectId(hostelId) },
            { $set: updateData }
        );

        if (result.modifiedCount === 0) {
            return res.status(400).json({
                success: false,
                message: 'No changes were made to the hostel data.'
            });
        }

        console.log(`Hostel "${hostelName}" updated by owner: ${req.session.username}`);

        // Send success response
        res.json({
            success: true,
            message: 'Hostel updated successfully! Your changes are now live.',
            hostelId: hostelId,
            hostelName: hostelName,
            totalRooms: totalRooms,
            priceRange: priceRange
        });

    } catch (error) {
        console.error('Error updating hostel data:', error);

        res.status(500).json({
            success: false,
            message: 'Something went wrong while updating your hostel. Please try again later.'
        });
    }
});

// Delete Hostel Route
app.delete('/deleteHostel/:id', requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only owners can delete hostels.'
            });
        }

        const hostelId = req.params.id;

        // Verify ownership before deletion
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId
        });

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: 'Hostel not found or you do not have permission to delete it.'
            });
        }

        // Soft delete - update status to 'deleted' instead of actually removing
        const result = await db.collection('hostels').updateOne(
            { _id: new ObjectId(hostelId), ownerId: req.session.userId },
            {
                $set: {
                    status: 'deleted',
                    deletedAt: new Date(),
                    updatedAt: new Date()
                }
            }
        );

        if (result.modifiedCount === 1) {
            // Update owner's hostel count
            try {
                const activeHostelsCount = await db.collection('hostels').countDocuments({
                    ownerId: req.session.userId,
                    status: 'active'
                });

                await db.collection('ownercollections').updateOne(
                    { _id: new ObjectId(req.session.userId) },
                    { $set: { totalHostels: activeHostelsCount } }
                );
            } catch (updateError) {
                console.log('Error updating owner stats, but hostel deleted successfully');
            }

            res.json({
                success: true,
                message: 'Hostel deleted successfully.'
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to delete hostel. Please try again.'
            });
        }
    } catch (error) {
        console.error('Error deleting hostel:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred while deleting the hostel.'
        });
    }
});

// Toggle Hostel Status Route
app.put('/toggleHostelStatus/:id', requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Only owners can modify hostel status.'
            });
        }

        const hostelId = req.params.id;
        const { status } = req.body;

        // Validate status
        if (!['active', 'inactive'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be either "active" or "inactive".'
            });
        }

        // Verify ownership before updating
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId,
            status: { $ne: 'deleted' }
        });

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: 'Hostel not found or you do not have permission to modify it.'
            });
        }

        // Update status
        const result = await db.collection('hostels').updateOne(
            { _id: new ObjectId(hostelId), ownerId: req.session.userId },
            {
                $set: {
                    status: status,
                    updatedAt: new Date(),
                    lastActive: status === 'active' ? new Date() : hostel.lastActive
                }
            }
        );

        if (result.modifiedCount === 1) {
            res.json({
                success: true,
                message: `Hostel ${status === 'active' ? 'activated' : 'deactivated'} successfully.`,
                newStatus: status
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to update hostel status. Please try again.'
            });
        }
    } catch (error) {
        console.error('Error updating hostel status:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred while updating the hostel status.'
        });
    }
});

// Get Hostel Analytics Route (Optional - for future use)
app.get('/hostelAnalytics/:id', requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.status(403).json({
                success: false,
                message: 'Access denied.'
            });
        }

        const hostelId = req.params.id;

        // Verify ownership
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId),
            ownerId: req.session.userId
        });

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: 'Hostel not found.'
            });
        }

        // Here you can add more detailed analytics
        // For now, return basic analytics
        const analytics = {
            views: hostel.analytics?.views || 0,
            inquiries: hostel.analytics?.inquiries || 0,
            bookings: hostel.analytics?.bookings || 0,
            rating: hostel.rating?.average || 0,
            reviewCount: hostel.rating?.count || 0,
            createdDate: hostel.createdAt,
            lastUpdated: hostel.updatedAt
        };

        res.json({
            success: true,
            analytics: analytics
        });
    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching analytics data.'
        });
    }
});

// Inquiry Routes for Direct Owner Contact
app.get('/inquiry/:id', requireAuth, async (req, res) => {
    try {
        const hostelId = req.params.id;

        // Validate hostelId
        if (!ObjectId.isValid(hostelId)) {
            return res.status(400).render('error', {
                message: 'Invalid hostel ID'
            });
        }

        // Fetch hostel details from database
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId)
        });

        if (!hostel) {
            return res.status(404).render('error', {
                message: 'Hostel not found'
            });
        }

        // Get user details for pre-filling form
        let userDetails = null;
        if (req.session.userId) {
            userDetails = await db.collection('logincollections').findOne({
                _id: new ObjectId(req.session.userId)
            }) || await db.collection('signupcollections').findOne({
                _id: new ObjectId(req.session.userId)
            }) || await db.collection('ownercollections').findOne({
                _id: new ObjectId(req.session.userId)
            });
        }

        res.render('user/inquiry', {
            hostel: hostel,
            user: userDetails || {
                username: req.session.username,
                email: req.session.username
            }
        });
    } catch (error) {
        console.error('Error loading inquiry page:', error);
        res.status(500).render('error', {
            message: 'Server error loading inquiry form'
        });
    }
});

// Handle inquiry form submission - Require authentication
app.post('/submit-inquiry', requireAuth, async (req, res) => {
    try {
        const {
            hostelId,
            userName,
            userEmail,
            userPhone,
            roomType,
            moveInDate,
            duration,
            message
        } = req.body;

        // Validate required fields
        if (!hostelId || !userName || !userEmail || !userPhone || !roomType) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields'
            });
        }

        // Ensure user is logged in and get their ID
        if (!req.session.userId) {
            return res.status(401).json({
                success: false,
                message: 'You must be logged in to send inquiries'
            });
        }

        // Validate hostelId
        if (!ObjectId.isValid(hostelId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid hostel ID'
            });
        }

        // Get hostel details for owner info
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId)
        });

        if (!hostel) {
            return res.status(404).json({
                success: false,
                message: 'Hostel not found'
            });
        }

        // Get user details from session/database for consistency
        const userDetails = await db.collection('logincollections').findOne({
            _id: new ObjectId(req.session.userId)
        }) || await db.collection('signupcollections').findOne({
            _id: new ObjectId(req.session.userId)
        }) || await db.collection('ownercollections').findOne({
            _id: new ObjectId(req.session.userId)
        });

        // Create inquiry record with proper user linking
        const inquiry = {
            // Core inquiry data
            hostelId: hostelId,
            hostelName: hostel.hostelName || hostel.name,

            // User information (from form and session)
            userId: req.session.userId, // Primary key for user linking
            userName: userName,
            userEmail: userEmail,
            userPhone: userPhone,
            userSessionEmail: req.session.username, // Session username/email for backup

            // Inquiry details
            roomType: roomType,
            moveInDate: moveInDate || null,
            duration: duration || null,
            message: message || '',

            // Timestamps and status
            inquiryDate: new Date(),
            status: 'pending',

            // Owner/Hostel information for quick access
            ownerId: hostel.ownerId || null,
            ownerName: hostel.ownerName,
            contactNumber: hostel.contactNumber,
            ownerEmail: hostel.ownerEmail || null,
            hostelAddress: hostel.address
        };

        // Save inquiry to database
        await db.collection('inquiries').insertOne(inquiry);

        // Redirect to success page with hostel ID
        res.redirect(`/inquiry-success/${hostelId}?inquiry=true`);

    } catch (error) {
        console.error('Error submitting inquiry:', error);
        res.status(500).json({
            success: false,
            message: 'Error submitting inquiry. Please try again.'
        });
    }
});

// Inquiry success page
app.get('/inquiry-success/:id', async (req, res) => {
    try {
        const hostelId = req.params.id;

        // Validate hostelId
        if (!ObjectId.isValid(hostelId)) {
            return res.status(400).render('error', {
                message: 'Invalid hostel ID'
            });
        }

        // Fetch hostel details from database
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(hostelId)
        });

        if (!hostel) {
            return res.status(404).render('error', {
                message: 'Hostel not found'
            });
        }

        res.render('user/inquiry-success', {
            hostel: hostel
        });
    } catch (error) {
        console.error('Error loading success page:', error);
        res.status(500).render('error', {
            message: 'Server error loading success page'
        });
    }
});

// Inquiry Management Routes

// Owner - View all inquiries for their hostels
app.get('/owner/inquiries', requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.status(403).redirect('/login');
        }

        const status = req.query.status || 'all';
        const ownerId = req.session.userId;

        // Get all hostels owned by this owner
        const ownerHostels = await db.collection('hostels').find({
            ownerId: ownerId
        }).toArray();

        const hostelIds = ownerHostels.map(h => h._id.toString());

        // Build query for inquiries
        let inquiryQuery = {
            hostelId: { $in: hostelIds }
        };

        if (status !== 'all') {
            inquiryQuery.status = status;
        }

        // Get inquiries with owner's hostel details
        const inquiries = await db.collection('inquiries').find(inquiryQuery)
            .sort({ inquiryDate: -1 })
            .toArray();

        // Get stats
        const allInquiries = await db.collection('inquiries').find({
            hostelId: { $in: hostelIds }
        }).toArray();

        const stats = {
            total: allInquiries.length,
            pending: allInquiries.filter(i => i.status === 'pending').length,
            accepted: allInquiries.filter(i => i.status === 'accepted').length,
            rejected: allInquiries.filter(i => i.status === 'rejected').length
        };

        res.render('owner/inquiries', {
            inquiries: inquiries,
            stats: stats,
            currentStatus: status
        });
    } catch (error) {
        console.error('Error loading owner inquiries:', error);
        res.status(500).render('error', {
            message: 'Error loading inquiries'
        });
    }
});

// Owner - Update inquiry status
app.post('/owner/inquiry/update-status', requireAuth, async (req, res) => {
    try {
        if (req.session.userType !== 'owner') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }

        const { inquiryId, status } = req.body;

        if (!inquiryId || !status || !['accepted', 'rejected'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid inquiry ID or status'
            });
        }

        // Verify the inquiry belongs to owner's hostel
        const inquiry = await db.collection('inquiries').findOne({
            _id: new ObjectId(inquiryId)
        });

        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: 'Inquiry not found'
            });
        }

        // Check if hostel belongs to this owner
        const hostel = await db.collection('hostels').findOne({
            _id: new ObjectId(inquiry.hostelId),
            ownerId: req.session.userId
        });

        if (!hostel) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized to update this inquiry'
            });
        }

        // Update inquiry status
        await db.collection('inquiries').updateOne(
            { _id: new ObjectId(inquiryId) },
            {
                $set: {
                    status: status,
                    responseDate: new Date(),
                    respondedBy: req.session.userId
                }
            }
        );

        res.json({ success: true, message: 'Inquiry status updated successfully' });
    } catch (error) {
        console.error('Error updating inquiry status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating inquiry status'
        });
    }
});

// User - View their inquiry history
app.get('/user/my-inquiries', requireAuth, async (req, res) => {
    try {
        const userId = req.session.userId;
        const userEmail = req.session.username; // This might be email

        if (!userId) {
            return res.status(401).redirect('/login');
        }

        // Get all inquiries by this user - prioritize userId, fallback to email for old data
        const inquiries = await db.collection('inquiries').find({
            $or: [
                { userId: userId }, // Primary method - by user ID
                { userId: { $exists: false }, userEmail: userEmail }, // Fallback for old inquiries without userId
                { userId: null, userEmail: userEmail } // Fallback for inquiries with null userId
            ]
        }).sort({ inquiryDate: -1 }).toArray();

        // Enrich inquiries with hostel and owner details
        for (let inquiry of inquiries) {
            const hostel = await db.collection('hostels').findOne({
                _id: new ObjectId(inquiry.hostelId)
            });

            if (hostel) {
                inquiry.ownerName = hostel.ownerName;
                inquiry.ownerPhone = hostel.contactNumber;
                inquiry.ownerEmail = hostel.ownerEmail;
                inquiry.contactNumber = hostel.contactNumber;
            }
        }

        res.render('user/my-inquiries', {
            inquiries: inquiries
        });
    } catch (error) {
        console.error('Error loading user inquiries:', error);
        res.status(500).render('error', {
            message: 'Error loading your inquiries'
        });
    }
});

// Start the server
app.listen(port, () => {
    console.log(`Example app listening at http://localhost:${port}`);
});

