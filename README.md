# IntelliDoc AI - Enhanced Document Processing System

A modern, AI-powered document processing system with React frontend and FastAPI backend, featuring real-time processing, batch operations, and intelligent data extraction.

## 🚀 Features

### Backend Enhancements
- **Advanced AI Processing**: Enhanced OCR with document preprocessing
- **Batch Processing**: Process multiple documents simultaneously
- **Real-time Updates**: WebSocket integration for live progress tracking
- **Document Templates**: Predefined templates for different document types
- **Export Functionality**: Export results in JSON and CSV formats
- **Enhanced Validation**: Improved data validation and confidence scoring
- **Performance Metrics**: Processing time tracking and accuracy measurement

### Frontend Features
- **Modern React UI**: Beautiful, responsive interface with Tailwind CSS
- **Real-time Dashboard**: Live statistics and progress tracking
- **Drag & Drop Upload**: Intuitive file upload with preview
- **Batch Operations**: Upload and process multiple files
- **Interactive Results**: Edit and validate extracted data
- **Advanced Analytics**: Comprehensive statistics and charts
- **Export Options**: Download results in multiple formats

## 🛠️ Technology Stack

### Backend
- **FastAPI**: Modern Python web framework
- **Google Gemini AI**: Advanced document analysis
- **Firebase Firestore**: Cloud database
- **WebSockets**: Real-time communication
- **PyMuPDF**: PDF processing
- **Pillow**: Image enhancement

### Frontend
- **React 18**: Modern React with hooks
- **Tailwind CSS**: Utility-first CSS framework
- **Recharts**: Data visualization
- **React Dropzone**: File upload handling
- **React Router**: Client-side routing
- **Axios**: HTTP client

## 📦 Installation

### Prerequisites
- Python 3.8+
- Node.js 16+
- Firebase project with Firestore enabled
- Google AI API key

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd aidocument/backend
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment Configuration**
   Create a `.env` file in the backend directory:
   ```env
   GOOGLE_API_KEY=your_google_ai_api_key
   ```

5. **Firebase Setup**
   - Download your Firebase service account key
   - Place it as `serviceaccountkey.json` in the backend directory
   - Or configure Firebase Admin SDK with environment variables

6. **Run the backend**
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd aidocument/frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm start
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

## 🎯 Usage

### Starting the Application

1. **Start Backend** (Terminal 1)
   ```bash
   cd backend
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Start Frontend** (Terminal 2)
   ```bash
   cd frontend
   npm start
   ```

3. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Key Features

#### Document Upload
- Single file upload with drag & drop
- Batch processing for multiple files
- Support for PNG, JPG, JPEG, and PDF files
- Real-time progress tracking

#### AI Processing
- Automatic document type classification
- Intelligent field extraction
- Confidence scoring for each field
- Data validation and error detection

#### Results Management
- Interactive results viewer
- Edit and correct extracted data
- Export results in JSON/CSV formats
- Save corrections for future learning

#### Analytics Dashboard
- Real-time processing statistics
- Document type distribution
- Success/failure rates
- Processing time analytics

## 🔧 API Endpoints

### Core Endpoints
- `POST /api/process-document-async/` - Upload single document
- `POST /api/batch-process/` - Process multiple documents
- `GET /api/job-status/{job_id}` - Get job status
- `GET /api/jobs/` - Get job history
- `PUT /api/job-update/{job_id}` - Update job results

### Advanced Endpoints
- `GET /api/dashboard-stats/` - Get dashboard statistics
- `GET /api/export-results/{job_id}` - Export job results
- `GET /api/templates/` - Get document templates
- `WebSocket /ws` - Real-time updates

## 🎨 UI Components

### Main Components
- **Dashboard**: Overview with statistics and charts
- **FileUpload**: Drag & drop file upload interface
- **JobHistory**: List and filter processing jobs
- **ResultsViewer**: Interactive results display
- **Statistics**: Advanced analytics and reporting

### Features
- **Responsive Design**: Works on desktop and mobile
- **Dark Theme**: Modern dark UI with glassmorphism effects
- **Real-time Updates**: Live progress and status updates
- **Interactive Charts**: Data visualization with Recharts
- **Toast Notifications**: User feedback and alerts

## 🔒 Security

- CORS configuration for frontend-backend communication
- Input validation and sanitization
- File type and size restrictions
- Secure API key management
- Firebase security rules

## 📊 Performance

- **Backend**: Async processing with FastAPI
- **Frontend**: React optimization with hooks
- **Database**: Firebase Firestore for scalability
- **Caching**: Efficient data caching strategies
- **WebSockets**: Real-time updates without polling

## 🏗️ Project Structure

```
aidocument/
├── 📁 backend/                 # FastAPI backend
│   ├── 📄 main.py             # Main application file
│   ├── 📄 validation_rules.py # Data validation logic
│   ├── 📄 requirements.txt    # Python dependencies
│   ├── 📄 serviceaccountkey.json # Firebase credentials
│   └── 📁 venv/               # Python virtual environment
├── 📁 frontend/               # React frontend
│   ├── 📁 src/                # Source code
│   │   ├── 📁 components/      # React components
│   │   │   ├── 📄 Dashboard.js    # Main dashboard
│   │   │   ├── 📄 FileUpload.js   # Upload interface
│   │   │   ├── 📄 JobHistory.js   # Job history
│   │   │   ├── 📄 ResultsViewer.js # Results display
│   │   │   ├── 📄 Statistics.js   # Analytics
│   │   │   └── 📄 Navigation.js   # Navigation bar
│   │   ├── 📁 contexts/       # React contexts
│   │   │   ├── 📄 JobContext.js   # Job management
│   │   │   └── 📄 WebSocketContext.js # WebSocket handling
│   │   ├── 📄 App.js          # Main app component
│   │   ├── 📄 index.js        # App entry point
│   │   └── 📄 index.css       # Global styles
│   ├── 📁 public/             # Static assets
│   │   ├── 📄 index.html      # HTML template
│   │   └── 📄 manifest.json   # PWA manifest
│   ├── 📁 node_modules/       # Node.js dependencies
│   ├── 📄 package.json        # Node.js dependencies
│   ├── 📄 package-lock.json   # Dependency lock file
│   ├── 📄 tailwind.config.js  # Tailwind configuration
│   └── 📄 postcss.config.js   # PostCSS configuration
└── 📄 README.md               # This file
```

## 🚀 Deployment

### Backend Deployment
- Deploy to cloud platforms (AWS, GCP, Azure)
- Use Docker containers for easy deployment
- Configure environment variables
- Set up Firebase production database

### Frontend Deployment
- Navigate to frontend directory: `cd frontend`
- Build production bundle: `npm run build`
- Deploy the `build` folder to static hosting (Netlify, Vercel)
- Configure API endpoints for production
- Set up CDN for optimal performance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/docs`
- Review the component documentation

## 🔄 Version History

- **v1.0.0**: Initial release with basic functionality
- **v2.0.0**: Enhanced AI processing and React frontend
- **v3.0.0**: Real-time updates and batch processing
- **v4.0.0**: Advanced analytics and export features

---

Built with ❤️ using React, FastAPI, and Google AI