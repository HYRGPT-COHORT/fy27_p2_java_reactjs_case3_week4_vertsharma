// main.jsx is the entry point of the React application
// we are adding browser router because we need multiple screens
//  browser route allows react router to manage these URLs without creating separate html pages

import React from "react";
import ReactDOM from 'react-dom/client';

import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);