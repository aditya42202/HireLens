# Getting Started with Interview Platform

## Quick Start Guide

### 1. Clone or Extract the Project
```bash
cd Interview
```

### 2. Start MongoDB
Make sure MongoDB is running on your machine:
```bash
# Windows
mongod

# macOS/Linux
brew services start mongodb-community
```

### 3. Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env file with your configuration
# Important: Add MongoDB URI and JWT Secret

# Start development server
npm run dev
```

Backend will run on: **http://localhost:5000**

### 4. Setup Frontend (in a new terminal)

```bash
cd frontend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm start
```

Frontend will run on: **http://localhost:3000**

## 🔑 Demo Credentials

### Test Login
- **Email**: demo@example.com
- **Password**: password123

### Create New Account
Navigate to signup page and create your account with:
- First Name & Last Name
- Email
- Password
- Select Role: Candidate or Interviewer
- Select User Type: Student or Professional

## 🎥 Using the Platform

### For Candidates
1. Login as candidate
2. Go to Dashboard
3. View upcoming interviews
4. Click "Join" to enter an interview
5. Use video, code editor, and chat

### For Interviewers
1. Login as interviewer
2. Go to Dashboard
3. Click "Create Interview"
4. Fill interview details
5. Schedule with candidates
6. Join interview when time comes
7. Give feedback after interview

### For Admins
1. Login as admin (manually set role in database)
2. Go to Admin Dashboard
3. Manage users, view analytics
4. Monitor platform activity

## 🛠️ Environment Configuration

### Backend .env
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/interview-platform
JWT_SECRET=your_super_secret_jwt_key_12345
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
NODE_ENV=development

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

REDIS_URL=redis://localhost:6379
```

### Frontend .env
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## 📚 Features Walkthrough

### 1. Authentication
- Secure signup with role selection
- JWT-based login
- Protected routes
- Profile management

### 2. Interview Management
- Create interview sessions
- Schedule with dates and times
- Invite candidates
- Track interview status
- Access control (direct or approval-based)

### 3. Real-time Interview
- **Video Conferencing**: WebRTC powered
- **Code Editor**: Monaco Editor with syntax highlighting
- **Screen Sharing**: Share your screen
- **Chat**: Real-time messaging
- **Recording**: Automatic recording

### 4. Feedback & Analytics
- Submit rating and feedback
- Performance analytics
- Interview history
- Candidate comparison

### 5. Admin Features
- User management
- Block/unblock users
- View platform statistics
- Monitor activities

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution**: Make sure MongoDB is running. Use `mongod` command.

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution**: Change port in .env or kill process using the port.

### WebSocket Connection Error
```
WebSocket connection failed
```
**Solution**: Ensure backend server is running and SOCKET_URL is correct.

### Camera/Microphone Permission
**Solution**: 
1. Allow camera and microphone access when prompted
2. Check browser permissions settings
3. Try a different browser

## 📱 Browser Support

- Chrome/Edge: ✅ Recommended
- Firefox: ✅ Supported
- Safari: ✅ Supported
- Opera: ✅ Supported

## 🔗 Useful Commands

### Backend
```bash
# Start development server
npm run dev

# Start production server
npm start

# Install specific package
npm install package-name
```

### Frontend
```bash
# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

## 📖 API Testing

### Using Postman/Insomnia
1. Import API collection
2. Set `{{base_url}}` to `http://localhost:5000/api`
3. Use demo credentials for authentication token
4. Test endpoints

### Sample Requests

**Login**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}'
```

**Create Interview**
```bash
curl -X POST http://localhost:5000/api/interviews \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"Backend Engineer Interview",
    "company":"TechCorp",
    "position":"Senior Backend",
    "scheduledDate":"2024-05-15T10:00:00",
    "duration":60
  }'
```

## 🔄 Workflow Examples

### Complete Interview Flow
1. **Create** → Interviewer creates interview
2. **Invite** → Candidates invited via link/email
3. **Join** → Participants join at scheduled time
4. **Interview** → Use video, code, chat
5. **Record** → Automatic recording saved
6. **Feedback** → Interviewer submits feedback
7. **Review** → Candidate views feedback

### Development Workflow
1. Make changes in code
2. Frontend auto-reloads with HMR
3. Backend requires manual refresh on changes (use nodemon for auto-reload)
4. Check browser console for frontend errors
5. Check terminal for backend errors

## 📞 Support & Help

### Common Issues
- Check MongoDB connection
- Verify environment variables
- Clear browser cache if UI looks broken
- Use `npm install` to ensure all dependencies
- Check console logs for error details

### Getting Help
1. Check README.md for full documentation
2. Review console logs for error messages
3. Check API responses for validation errors
4. Verify database records

## 🎉 Next Steps

1. Customize branding and colors
2. Add more programming languages
3. Implement code execution service
4. Add email notifications
5. Deploy to production
6. Scale with Docker/Kubernetes

---

**Happy Interviewing! 🚀**
