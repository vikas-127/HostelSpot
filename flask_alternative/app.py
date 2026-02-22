"""
Flask Alternative for HostelSpot Contact Form
Complete Flask application with MongoDB integration and email functionality
"""

from flask import Flask, render_template, request, jsonify, redirect, url_for, session
from pymongo import MongoClient
import smtplib
from email.mime.text import MimeText
from email.mime.multipart import MimeMultipart
from datetime import datetime
import os
from werkzeug.security import generate_password_hash, check_password_hash
import re

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'  # Change this to a secure secret key

# MongoDB Configuration
MONGO_URI = 'mongodb://localhost:27017'
DATABASE_NAME = 'hostelDB'

# Email Configuration
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USERNAME = 'hostelspot059@gmail.com'
EMAIL_PASSWORD = 'your-app-password'  # Replace with your app password

# Initialize MongoDB
try:
    client = MongoClient(MONGO_URI)
    db = client[DATABASE_NAME]
    print(f"Connected to MongoDB - {DATABASE_NAME}")
except Exception as e:
    print(f"Failed to connect to MongoDB: {e}")

def send_email(contact_data):
    """Send email notification for contact form submission"""
    try:
        # Create message
        msg = MimeMultipart('alternative')
        msg['Subject'] = f"New Contact Form Submission: {contact_data.get('subject', 'No Subject')}"
        msg['From'] = EMAIL_USERNAME
        msg['To'] = 'hostelspot059@gmail.com'

        # HTML email template
        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">
                New Contact Form Submission
            </h2>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #2c3e50; margin-top: 0;">Contact Details:</h3>
                <p><strong>Name:</strong> {contact_data.get('name', '')}</p>
                <p><strong>Email:</strong> {contact_data.get('email', '')}</p>
                <p><strong>Subject:</strong> {contact_data.get('subject', '')}</p>
                <p><strong>Submitted:</strong> {contact_data.get('submitted_at', datetime.now()).strftime('%Y-%m-%d %H:%M:%S')}</p>
            </div>
            
            <div style="background-color: #ffffff; padding: 20px; border: 1px solid #dee2e6; border-radius: 5px;">
                <h3 style="color: #2c3e50; margin-top: 0;">Message:</h3>
                <p style="white-space: pre-wrap; line-height: 1.6;">{contact_data.get('message', '')}</p>
            </div>
            
            <div style="margin-top: 20px; padding: 15px; background-color: #e8f4f8; border-radius: 5px; font-size: 12px; color: #666;">
                <p><strong>Technical Info:</strong></p>
                <p>IP Address: {contact_data.get('ip_address', 'Unknown')}</p>
                <p>User Agent: {contact_data.get('user_agent', 'Unknown')}</p>
            </div>
        </body>
        </html>
        """

        # Plain text version
        text_body = f"""
        New Contact Form Submission

        Name: {contact_data.get('name', '')}
        Email: {contact_data.get('email', '')}
        Subject: {contact_data.get('subject', '')}
        Submitted: {contact_data.get('submitted_at', datetime.now()).strftime('%Y-%m-%d %H:%M:%S')}

        Message:
        {contact_data.get('message', '')}

        Technical Info:
        IP Address: {contact_data.get('ip_address', 'Unknown')}
        User Agent: {contact_data.get('user_agent', 'Unknown')}
        """

        # Attach parts
        text_part = MimeText(text_body, 'plain')
        html_part = MimeText(html_body, 'html')
        msg.attach(text_part)
        msg.attach(html_part)

        # Send email
        server = smtplib.SMTP(EMAIL_HOST, EMAIL_PORT)
        server.starttls()
        server.login(EMAIL_USERNAME, EMAIL_PASSWORD)
        server.send_message(msg)
        server.quit()
        
        return True
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False

@app.route('/')
def index():
    """Home page"""
    return render_template('index.html')

@app.route('/contact', methods=['GET', 'POST'])
def contact():
    """Contact page with form handling"""
    if request.method == 'GET':
        return render_template('contact.html')
    
    elif request.method == 'POST':
        try:
            # Get form data
            name = request.form.get('name', '').strip()
            email = request.form.get('email', '').strip()
            subject = request.form.get('subject', '').strip()
            message = request.form.get('message', '').strip()
            
            # Validation
            if not name or not email or not message:
                return jsonify({
                    'success': False,
                    'message': 'Please fill in all required fields (Name, Email, Message).'
                }), 400
            
            # Email validation
            email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
            if not re.match(email_pattern, email):
                return jsonify({
                    'success': False,
                    'message': 'Please enter a valid email address.'
                }), 400
            
            # Create contact submission object
            contact_submission = {
                'name': name,
                'email': email,
                'subject': subject or 'No Subject',
                'message': message,
                'submitted_at': datetime.now(),
                'ip_address': request.environ.get('HTTP_X_FORWARDED_FOR', request.environ.get('REMOTE_ADDR')),
                'user_agent': request.headers.get('User-Agent', '')
            }
            
            # Save to MongoDB
            try:
                contacts_collection = db.contact
                result = contacts_collection.insert_one(contact_submission)
                print(f'Contact submission saved to database: {result.inserted_id}')
            except Exception as db_error:
                print(f'Database error: {db_error}')
                # Continue with email sending even if database fails
            
            # Send email notification
            email_sent = send_email(contact_submission)
            
            if email_sent:
                return jsonify({
                    'success': True,
                    'message': 'Thank you for your message! We\'ll get back to you soon.'
                })
            else:
                return jsonify({
                    'success': True,
                    'message': 'Your message has been saved, but email notification failed. We\'ll still get back to you soon!'
                })
                
        except Exception as e:
            print(f"Contact form error: {e}")
            return jsonify({
                'success': False,
                'message': 'Something went wrong. Please try again later.'
            }), 500

@app.route('/about')
def about():
    """About page"""
    return render_template('about.html')

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return render_template('404.html'), 404

@app.errorhandler(500)
def internal_error(error):
    return render_template('500.html'), 500

if __name__ == '__main__':
    # Create templates directory if it doesn't exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static/css', exist_ok=True)
    os.makedirs('static/js', exist_ok=True)
    os.makedirs('static/images', exist_ok=True)
    
    app.run(debug=True, host='0.0.0.0', port=5000)