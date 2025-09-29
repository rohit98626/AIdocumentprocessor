import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Dashboard from './components/Dashboard';
import FileUpload from './components/FileUpload';
import JobHistory from './components/JobHistory';
import ResultsViewer from './components/ResultsViewer';
import Statistics from './components/Statistics';
import Navigation from './components/Navigation';
import { WebSocketProvider } from './contexts/WebSocketContext';
import { JobProvider } from './contexts/JobContext';

function App() {
  return (
    <WebSocketProvider>
      <JobProvider>
        <Router>
          <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
            <Navigation />
            <main className="container mx-auto px-4 py-8">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/upload" element={<FileUpload />} />
                <Route path="/history" element={<JobHistory />} />
                <Route path="/results/:jobId" element={<ResultsViewer />} />
                <Route path="/statistics" element={<Statistics />} />
              </Routes>
            </main>
            <Toaster 
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: 'rgba(15, 23, 42, 0.9)',
                  color: '#fff',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                },
              }}
            />
          </div>
        </Router>
      </JobProvider>
    </WebSocketProvider>
  );
}

export default App;
