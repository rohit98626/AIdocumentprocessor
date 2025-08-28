# main.py
# This is the updated backend server code with PDF processing capabilities.
# It can now accept and process both image and PDF files.

# --- Installation & Setup ---
# (No new libraries needed)
# Ensure `validation_rules.py` is in the same directory.

# --- How to Run ---
# uvicorn main:app --reload

import os
import json
import logging
import uuid
import re
import google.generativeai as genai
import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime, timezone
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from collections import Counter
from dotenv import load_dotenv

from validation_rules import run_validation

# --- Logging Setup ---
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Load Environment Variables ---
load_dotenv()
API_KEY = os.getenv("GOOGLE_API_KEY")

# --- Firebase Initialization ---
try:
    cred = credentials.ApplicationDefault()
    if not firebase_admin._apps:
        firebase_admin.initialize_app(cred)
    logger.info("Firebase Admin SDK configured successfully.")
except Exception as e:
    logger.error(f"Failed to initialize Firebase Admin SDK: {e}")

db = firestore.client()
jobs_collection = db.collection('jobs')
corrections_collection = db.collection('corrections')


# --- Gemini AI Initialization ---
if not API_KEY:
    logger.error("ERROR: GOOGLE_API_KEY environment variable not found.")
else:
    genai.configure(api_key=API_KEY)
    logger.info("Google AI SDK configured successfully.")

# --- FastAPI App Initialization ---
app = FastAPI(
    title="AI Document Processing API",
    description="An API that processes images and PDFs, and logs corrections.",
    version="8.0.0" # Major version update for PDF Support
)

# --- CORS Middleware ---
origins = ["http://localhost", "http://localhost:8080", "http://127.0.0.1:5500", "null"]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# --- Pydantic Models ---
class ExtractedField(BaseModel):
    field_name: str
    value: Optional[str]
    confidence: Optional[float] = None

class Job(BaseModel):
    job_id: str
    status: str
    fileName: str
    createdAt: datetime
    result: Optional[List[ExtractedField]] = None

class JobListResponse(BaseModel):
    jobs: List[Job]

class JobCreationResponse(BaseModel):
    job_id: str

class JobUpdateRequest(BaseModel):
    result: List[ExtractedField]

class DashboardStatsResponse(BaseModel):
    total_processed: int
    successful: int
    needs_review: int
    failed: int
    doc_types: Dict[str, int]

# --- PROMPT TEMPLATES ---
PROMPT_TEMPLATES = {
    "invoice": """
        You are an expert in processing invoices. Extract the following fields: 'Invoice Number', 'Vendor Name', 'Customer Name', 'Invoice Date', 'Due Date', 'Total Amount', and 'Tax Amount'.
        Your response MUST be a valid JSON array of objects. Each object must have two keys: 'field_name' and 'value'.
    """,
    "grade_report": """
        You are an expert in processing academic records. Extract the following fields from the "Semester Grade Report": 'Student Name', 'Program', 'Institute', 'Academic Year', 'Enrollment No', and 'SGPA'.
        Your response MUST be a valid JSON array of objects. Each object must have two keys: 'field_name' and 'value'.
    """,
    "unknown": """
        You are an intelligent document analysis engine. Extract all the important, relevant key-value pairs from the document.
        Your response MUST be a valid JSON array of objects. Each object must have two keys: 'field_name' and 'value'.
    """
}

# --- AI Extraction Logic ---
async def perform_ai_extraction(job_id: str, file_name: str, content_type: str, content: bytes):
    logger.info(f"[{job_id}] Starting AI pipeline for {file_name}")
    job_ref = jobs_collection.document(job_id)
    job_ref.update({'status': 'processing'})
    try:
        # UPDATED: The 'document_part' can handle images or PDFs
        document_part = {"mime_type": content_type, "data": content}
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # STEP 1: CLASSIFY
        classification_prompt = "Analyze this document and identify its type. Respond with a single, concise label, such as 'invoice', 'receipt', or 'grade_report'. If you are unsure, respond with 'unknown'."
        response = await model.generate_content_async([classification_prompt, document_part])
        doc_type = response.text.strip().lower().replace(" ", "_")
        
        # STEP 2: EXTRACT
        extraction_prompt = PROMPT_TEMPLATES.get(doc_type, PROMPT_TEMPLATES["unknown"])
        response = await model.generate_content_async([extraction_prompt, document_part])
        raw_text = response.text.strip()
        match = re.search(r'\[.*\]', raw_text, re.DOTALL)
        if not match:
            raise ValueError(f"AI model did not return a valid JSON array for extraction.")
        json_text = match.group(0)
        extracted_data = json.loads(json_text)
        
        # STEP 3: VALIDATE
        is_valid, validation_errors = run_validation(doc_type, extracted_data)
        
        # STEP 4: STORE RESULTS
        final_data = [{"field_name": "Document Type", "value": doc_type}] + extracted_data
        if not is_valid:
            error_field = {"field_name": "Validation Errors", "value": ", ".join(validation_errors)}
            final_data.append(error_field)
            final_status = 'completed_with_errors'
        else:
            final_status = 'completed'
        validated_fields = [ExtractedField(**{**item, "confidence": 0.98}) for item in final_data]
        result_for_db = [field.model_dump() for field in validated_fields]
        job_ref.update({'status': final_status, 'result': result_for_db})
        logger.info(f"[{job_id}] AI pipeline finished with status: {final_status}.")
    except Exception as e:
        logger.error(f"[{job_id}] AI pipeline failed: {e}")
        error_result = [{'field_name': 'Error', 'value': str(e), 'confidence': 1.0}]
        job_ref.update({'status': 'failed', 'result': error_result})


# --- API Endpoints ---
@app.post("/api/process-document-async/", response_model=JobCreationResponse, status_code=202)
async def process_document_async(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    # UPDATED: Added 'application/pdf' to the list of allowed content types
    allowed_content_types = ["image/jpeg", "image/png", "application/pdf"]
    if file.content_type not in allowed_content_types:
        raise HTTPException(status_code=400, detail=f"Invalid file type. Allowed types are: {', '.join(allowed_content_types)}")
        
    job_id = str(uuid.uuid4())
    contents = await file.read()
    job_ref = jobs_collection.document(job_id)
    job_ref.set({
        "status": "queued", "result": None, "fileName": file.filename,
        "createdAt": datetime.now(timezone.utc)
    })
    background_tasks.add_task(perform_ai_extraction, job_id, file.filename, file.content_type, contents)
    return {"job_id": job_id}

@app.get("/api/job-status/{job_id}", response_model=Job)
async def get_job_status(job_id: str):
    job_ref = jobs_collection.document(job_id)
    job_doc = job_ref.get()
    if not job_doc.exists:
        raise HTTPException(status_code=404, detail="Job not found")
    return Job(job_id=job_id, **job_doc.to_dict())

@app.get("/api/jobs/", response_model=JobListResponse)
async def get_all_jobs():
    try:
        docs_query = jobs_collection.order_by("createdAt", direction=firestore.Query.DESCENDING).limit(50)
        docs = docs_query.stream()
        jobs_list = [Job(job_id=doc.id, **doc.to_dict()) for doc in docs]
        return {"jobs": jobs_list}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Could not fetch job history.")

@app.put("/api/job-update/{job_id}", status_code=200)
async def update_job(job_id: str, update_data: JobUpdateRequest):
    job_ref = jobs_collection.document(job_id)
    job_doc = job_ref.get()
    if not job_doc.exists:
        raise HTTPException(status_code=404, detail="Job not found")
    try:
        result_for_db = [field.model_dump() for field in update_data.result]
        job_ref.update({'result': result_for_db, 'status': 'manually_approved'})
        corrections_collection.add({
            'original_job_id': job_id,
            'original_file_name': job_doc.to_dict().get('fileName'),
            'corrected_at': datetime.now(timezone.utc),
            'corrected_data': result_for_db
        })
        return {"message": "Job updated and correction saved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to save corrections.")

@app.get("/api/dashboard-stats/", response_model=DashboardStatsResponse)
async def get_dashboard_stats():
    try:
        docs = jobs_collection.stream()
        status_counts = Counter()
        doc_type_counts = Counter()
        for doc in docs:
            job_data = doc.to_dict()
            status = job_data.get("status")
            if status: status_counts[status] += 1
            if status in ['completed', 'completed_with_errors', 'manually_approved']:
                result = job_data.get("result", [])
                if result and result[0].get("field_name") == "Document Type":
                    doc_type = result[0].get("value", "unknown")
                    doc_type_counts[doc_type] += 1
        total = sum(status_counts.values()) - status_counts['queued'] - status_counts['processing']
        return {
            "total_processed": total,
            "successful": status_counts['completed'] + status_counts['manually_approved'],
            "needs_review": status_counts['completed_with_errors'],
            "failed": status_counts['failed'],
            "doc_types": dict(doc_type_counts)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail="Could not calculate dashboard statistics.")

@app.get("/")
def read_root():
    return {"message": "Welcome to the Asynchronous AI Document Processing API with Firestore."}
