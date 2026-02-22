# HostelSpot 🏠

A comprehensive web application for finding and managing hostel accommodations with advanced user management, email verification, and inquiry system.

## ✨ Features

### 🔐 **Authentication System**
- **User Registration**: Complete email verification system
- **Owner Registration**: Separate registration for hostel owners
- **Email Verification**: Secure token-based email verification
- **Password Security**: Bcrypt hashing for all passwords
- **Cross-Collection Validation**: No duplicate usernames between users and owners

### 🏠 **Hostel Management**
- **Dynamic Hostel Listings**: Database-driven hostel display
- **Advanced Search**: Filter by location, price, amenities
- **Room Types**: Single, Double, Triple, Dormitory options
- **Detailed Information**: Amenities, rules, pricing, contact details
- **Image Gallery**: Multiple hostel images

### 📧 **Inquiry System**
- **User Inquiries**: Send inquiries about hostels
- **Owner Dashboard**: Manage and respond to inquiries
- **Inquiry Tracking**: Track inquiry status and responses
- **Email Notifications**: Automated inquiry notifications

### 👥 **User Management**
- **User Dashboard**: Personal profile and inquiry history
- **Owner Dashboard**: Manage hostels and inquiries
- **Session Management**: Secure authentication sessions
- **Role-based Access**: Different access levels for users and owners

## 🛠️ **Technology Stack**

- **Backend**: Node.js with Express.js
- **Database**: MongoDB with native driver
- **Template Engine**: EJS
- **Authentication**: Custom session-based auth with bcrypt
- **Email**: Nodemailer with Gmail integration
- **Frontend**: Bootstrap 5, Custom CSS
- **File Upload**: Multer for image handling

## 📁 **Project Structure**

```
HostelSpot-project/
├── app.js                 # Main server file
├── package.json           # Dependencies and scripts
├── public/               # Static files
│   └── images/          # Hostel and UI images
├── views/               # EJS templates
│   ├── auth/           # Authentication pages
│   ├── user/           # User-specific pages
│   ├── owner/          # Owner-specific pages
│   └── partials/       # Reusable components
└── README.md           # This file
```

## 🚀 **Installation & Setup**

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/HostelSpot-project.git
   cd HostelSpot-project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up MongoDB**
   - Install MongoDB locally or use MongoDB Atlas
   - Update connection string in app.js if needed
   - Default: `mongodb://localhost:27017/hostelDB`

4. **Configure Email (Optional)**
   - Update email credentials in app.js for verification emails
   - Or set up environment variables for production

5. **Start the server**
   ```bash
   node app.js
   ```

6. **Access the application**
   - Open browser and go to `http://localhost:5000`

## 📱 **Usage**

### **For Users:**
1. Register at `/signUp`
2. Verify email address
3. Login and search for hostels
4. Send inquiries to hostel owners
5. Track inquiry status in dashboard

### **For Owners:**
1. Register at `/register`
2. Verify email address
3. Login and access owner dashboard
4. Add hostel listings
5. Manage inquiries from users

## 🔧 **Key Routes**

- `/` - Home page with featured hostels
- `/signUp` - User registration
- `/register` - Owner registration
- `/login` - Login page
- `/search` - Hostel search
- `/hostel-details/:id` - Individual hostel page
- `/user` - User dashboard
- `/owner` - Owner dashboard

## 🛡️ **Security Features**

- Email verification for all new accounts
- Password hashing with bcrypt
- Session-based authentication
- CSRF protection considerations
- Input validation and sanitization
- Secure file upload handling

## 📊 **Database Collections**

- `hostels` - Hostel listings and details
- `users` - User accounts (new system)
- `ownercollections` - Owner accounts
- `inquiries` - User inquiries and responses
- Legacy collections for backward compatibility

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## ‍💻 **Author**

Created for hostel management and accommodation finding.

## 🔮 **Future Enhancements**

- Payment integration
- Real-time chat system
- Advanced booking system
- Mobile app development
- API development for third-party integrations
- Advanced analytics dashboard

---

**Happy Hosting! 🏠✨**