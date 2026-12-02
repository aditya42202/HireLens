# INT2 - Online Interview Platform

## 1. Project Overview
This project is a MERN-based online interview platform designed for candidates, interviewers, and administrators. It includes interview scheduling, real-time communication, secure authentication, dashboarding, and assessment workflows.

## 2. Problem Statement
Organizations need a secure and scalable interview tooling platform that can manage scheduling, candidate evaluation, live communication, resume screening, and integrity monitoring while staying easy to deploy and maintain.

## 3. Solution
The platform combines a Node.js/Express backend, MongoDB persistence, real-time Socket.io communication, and a React frontend. The codebase already includes core interview and dashboard flows, and this upgrade focuses on security hardening, API consistency, environment hygiene, and a production-ready foundation.

## 4. Features
- Candidate registration and authentication
- Role-based access control
- Interview scheduling and management
- Real-time interview room events
- Resume upload and analysis scaffolding
- Quiz and coding challenge workflows
- Integrity tracking and violation logging
- Dashboard views for candidate, interviewer, and admin users
- Centralized API error response format
- Environment-based configuration for production deployments

## 5. Tech Stack
- Backend: Node.js, Express, MongoDB, Mongoose, Socket.io
- Frontend: React, React Router, Tailwind CSS, Recharts, Framer Motion
- Security: JWT, bcryptjs, helmet, CORS, rate limiting
- Testing: Jest, Supertest

## 6. Architecture
- Frontend React app for user workflows and dashboards
- Express API for authentication, scheduling, assessment, and reporting
- MongoDB models for users, interviews, quizzes, resume metadata, and violations
- Socket server for interview and chat events
- AI service abstraction for future provider replacements

## 7. Installation
### Backend
1. cd backend
2. npm install
3. copy .env.example to .env
4. update env values
5. npm run dev

### Frontend
1. cd frontend
2. npm install
3. copy .env.example to .env
4. npm start

## 8. Environment Variables
See the backend and frontend .env.example files in the repo root directories.

Required backend values include:
- PORT
- NODE_ENV
- MONGODB_URI
- JWT_SECRET
- JWT_REFRESH_SECRET
- FRONTEND_URL
- ALLOWED_ORIGINS

Required frontend values include:
- REACT_APP_API_URL
- REACT_APP_SOCKET_URL

## 9. Running Frontend
From the frontend folder:
- npm install
- npm start

## 10. Running Backend
From the backend folder:
- npm install
- npm run dev

## 11. API Documentation
Authentication and interview endpoints are available through the Express routes in the backend source. The current base route is /api. For full API detail, inspect the route files under backend/src/routes.

## 12. Screenshots Placeholders
- Candidate dashboard mockup
- Interviewer dashboard mockup
- Admin analytics mockup
- Interview room mockup

## 13. Security
- Secrets are stored in env files only
- JWT auth is enforced on protected routes
- Passwords are hashed with bcryptjs
- Rate limiting is enabled for authentication traffic
- CORS and helmet are enabled
- Validation middleware is in place for auth requests

## 14. Future Scope
This app is prepared for AI-driven evaluation, secure coding sandboxing, deeper analytics, and advanced monitoring. See FUTURE_SCOPE.md for the roadmap.

## 15. Notes
The project already had substantial functionality before this upgrade. This documentation reflects the stable foundation now in place, and it intentionally avoids claiming features that were not verified in runtime and builds.

---

## Appendix: Core running commands
- Backend tests: npm test
- Backend dev server: npm run dev
- Frontend build: npm run build
- Frontend local app: npm start


### Design Elements
- **Modern Gradient Backgrounds**: Eye-catching purple to pink gradients
- **Glassmorphism Effects**: Semi-transparent cards with backdrop blur
- **Smooth Animations**: Framer Motion for fluid transitions
- **Responsive Layout**: Mobile, tablet, and desktop support
- **Dark Mode Ready**: Dark theme for code editor and interview room

### Components
- Reusable card components
- Form components with validation
- Modal dialogs
- Loading skeletons
- Toast notifications
- Progress indicators

## 🔐 Security Features

- JWT token-based authentication
- Password hashing with bcryptjs
- Protected API routes with role checking
- CORS configuration for secure requests
- Input validation on both client and server
- Secure WebSocket connections
- SQL injection prevention with MongoDB

## 📊 Database Schema

### User
- firstName, lastName, email, password
- role (candidate, interviewer, admin)
- userType (student, professional)
- phone, profileImage, company, designation
- skills, bio, lastLogin
- isVerified, isActive, isBlocked

### Interview
- title, description, company, position
- interviewer, candidates
- scheduledDate, duration, status
- secretLink, recordingUrl
- programmingLanguages, difficulty
- accessType (direct, approval-based)

### Chat
- interviewId, sender, message
- messageType (text, code, notification)
- timestamp, isRead

### Feedback
- interview, interviewer, candidate
- rating (communication, technical, problem-solving, code quality, overall)
- comments, strengths, areasOfImprovement
- recommendation (hire, maybe, reject, pending)
- testCasesPassed, testCasesTotal

### Question
- title, description, difficulty, category
- programmingLanguage, boilerplateCode
- testCases, constraints, examples
- timeLimit, memoryLimit, isPublic

## 🚀 Deployment

### Backend (Heroku/Railway)
1. Set up environment variables
2. Push to git repository
3. Connect to hosting platform
4. Deploy

### Frontend (Vercel/Netlify)
1. Build the project: `npm run build`
2. Connect to hosting platform
3. Deploy

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 📞 Support

For support, email support@interviewplatform.com or create an issue in the repository.

## 🎓 Learning Resources

- [Node.js Documentation](https://nodejs.org/docs/)
- [React Documentation](https://react.dev/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Socket.io Documentation](https://socket.io/docs/)
- [WebRTC Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)

## 🙌 Acknowledgments

- React.js and Vue.js communities
- MongoDB and Node.js documentation
- Socket.io for real-time communication
- Tailwind CSS for styling

---

**Built with ❤️ by the Development Team**
