# main.py
# Enhanced AI Document Processing API with advanced features
# Supports batch processing, document templates, OCR improvements, and real-time updates

# --- Installation & Setup ---
# pip install -r requirements.txt
# Ensure `validation_rules.py` is in the same directory.

# --- How to Run ---
# uvicorn main:app --reload --host 0.0.0.0 --port 8000

import os
import json
import logging
import uuid
import re
import asyncio
import base64
from io import BytesIO
import google.generativeai as genai
import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime, timezone
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from collections import Counter
from dotenv import load_dotenv
import aiofiles
from PIL import Image
import fitz  # PyMuPDF for PDF processing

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
origins = [
    "http://localhost:3000",  # React dev server
    "http://localhost:3001", 
    "http://localhost:8080", 
    "http://127.0.0.1:5501", 
    "http://127.0.0.1:3000",
    "null"
]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# --- WebSocket Connection Manager ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                # Remove disconnected connections
                self.active_connections.remove(connection)

manager = ConnectionManager()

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
    processing_time_avg: float
    accuracy_rate: float

class BatchProcessRequest(BaseModel):
    files: List[str]  # Base64 encoded files
    file_names: List[str]
    file_types: List[str]

class DocumentTemplate(BaseModel):
    template_id: str
    name: str
    description: str
    fields: List[Dict[str, Any]]
    validation_rules: Dict[str, Any]

class ProcessingProgress(BaseModel):
    job_id: str
    status: str
    progress: float
    message: str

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

# --- Enhanced AI Extraction Logic ---
async def preprocess_document(content: bytes, content_type: str) -> bytes:
    """Preprocess document for better OCR accuracy"""
    try:
        if content_type == "application/pdf":
            # Convert PDF to high-quality image
            doc = fitz.open(stream=content, filetype="pdf")
            page = doc[0]  # First page
            mat = fitz.Matrix(2.0, 2.0)  # 2x zoom for better quality
            pix = page.get_pixmap(matrix=mat)
            img_data = pix.tobytes("png")
            doc.close()
            return img_data
        elif content_type in ["image/jpeg", "image/png"]:
            # Enhance image quality
            img = Image.open(BytesIO(content))
            # Convert to RGB if needed
            if img.mode != 'RGB':
                img = img.convert('RGB')
            # Enhance contrast and sharpness
            from PIL import ImageEnhance
            enhancer = ImageEnhance.Contrast(img)
            img = enhancer.enhance(1.2)
            enhancer = ImageEnhance.Sharpness(img)
            img = enhancer.enhance(1.1)
            
            output = BytesIO()
            img.save(output, format='PNG', quality=95)
            return output.getvalue()
    except Exception as e:
        logger.warning(f"Document preprocessing failed: {e}")
        return content

async def perform_ai_extraction(job_id: str, file_name: str, content_type: str, content: bytes):
    logger.info(f"[{job_id}] Starting enhanced AI pipeline for {file_name}")
    job_ref = jobs_collection.document(job_id)
    start_time = datetime.now()
    
    try:
        # Update progress
        await update_progress(job_id, "processing", 10, "Preprocessing document...")
        
        # STEP 1: PREPROCESS
        processed_content = await preprocess_document(content, content_type)
        await update_progress(job_id, "processing", 25, "Analyzing document structure...")
        
        # STEP 2: CLASSIFY
        document_part = {"mime_type": "image/png", "data": processed_content}
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        classification_prompt = """
        Analyze this document and identify its type. Consider the layout, text patterns, and visual elements.
        Respond with a single, concise label from these options:
        - invoice
        - receipt  
        - grade_report
        - contract
        - medical_record
        - bank_statement
        - tax_document
        - unknown
        
        If you are unsure, respond with 'unknown'.
        """
        
        response = await model.generate_content_async([classification_prompt, document_part])
        doc_type = response.text.strip().lower().replace(" ", "_")
        await update_progress(job_id, "processing", 50, f"Document classified as: {doc_type}")
        
        # STEP 3: EXTRACT WITH ENHANCED PROMPT
        extraction_prompt = PROMPT_TEMPLATES.get(doc_type, PROMPT_TEMPLATES["unknown"])
        enhanced_prompt = f"""
        {extraction_prompt}
        
        IMPORTANT INSTRUCTIONS:
        1. Extract ALL visible text and data fields
        2. For dates, use YYYY-MM-DD format
        3. For amounts, include currency symbols
        4. If a field is not found, use "N/A"
        5. Be precise and accurate
        6. Return ONLY a valid JSON array
        """
        
        response = await model.generate_content_async([enhanced_prompt, document_part])
        raw_text = response.text.strip()
        
        # Enhanced JSON extraction
        json_match = re.search(r'\[.*\]', raw_text, re.DOTALL)
        if not json_match:
            # Try alternative patterns
            json_match = re.search(r'\{.*\}', raw_text, re.DOTALL)
            if json_match:
                # Convert single object to array
                single_obj = json.loads(json_match.group(0))
                extracted_data = [single_obj] if isinstance(single_obj, dict) else single_obj
            else:
                raise ValueError("AI model did not return valid JSON for extraction.")
        else:
            extracted_data = json.loads(json_match.group(0))
        
        await update_progress(job_id, "processing", 75, "Validating extracted data...")
        
        # STEP 4: VALIDATE
        is_valid, validation_errors = run_validation(doc_type, extracted_data)
        
        # STEP 5: ENRICH DATA
        enriched_data = await enrich_extracted_data(extracted_data, doc_type)
        
        # STEP 6: STORE RESULTS
        processing_time = (datetime.now() - start_time).total_seconds()
        final_data = [
            {"field_name": "Document Type", "value": doc_type, "confidence": 0.95},
            {"field_name": "Processing Time", "value": f"{processing_time:.2f}s", "confidence": 1.0}
        ] + enriched_data
        
        if not is_valid:
            error_field = {"field_name": "Validation Errors", "value": ", ".join(validation_errors), "confidence": 1.0}
            final_data.append(error_field)
            final_status = 'completed_with_errors'
        else:
            final_status = 'completed'
            
        validated_fields = [ExtractedField(**{**item, "confidence": item.get("confidence", 0.9)}) for item in final_data]
        result_for_db = [field.model_dump() for field in validated_fields]
        
        job_ref.update({
            'status': final_status, 
            'result': result_for_db,
            'processing_time': processing_time,
            'completed_at': datetime.now(timezone.utc)
        })
        
        await update_progress(job_id, final_status, 100, f"Processing completed in {processing_time:.2f}s")
        logger.info(f"[{job_id}] Enhanced AI pipeline finished with status: {final_status} in {processing_time:.2f}s")
        
    except Exception as e:
        logger.error(f"[{job_id}] Enhanced AI pipeline failed: {e}")
        error_result = [{'field_name': 'Error', 'value': str(e), 'confidence': 1.0}]
        job_ref.update({'status': 'failed', 'result': error_result, 'completed_at': datetime.now(timezone.utc)})
        await update_progress(job_id, "failed", 0, f"Processing failed: {str(e)}")

async def enrich_extracted_data(data: List[Dict], doc_type: str) -> List[Dict]:
    """Enrich extracted data with additional processing"""
    enriched = []
    for item in data:
        enriched_item = item.copy()
        
        # Add confidence scoring based on field characteristics
        if item.get('value'):
            confidence = calculate_confidence(item['value'], item['field_name'])
            enriched_item['confidence'] = confidence
            
        # Format specific field types
        if 'date' in item['field_name'].lower():
            enriched_item['value'] = format_date(item['value'])
        elif 'amount' in item['field_name'].lower() or 'total' in item['field_name'].lower():
            enriched_item['value'] = format_currency(item['value'])
            
        enriched.append(enriched_item)
    
    return enriched

def calculate_confidence(value: str, field_name: str) -> float:
    """Calculate confidence score for extracted field"""
    base_confidence = 0.8
    
    # Increase confidence for well-formatted data
    if field_name.lower().find('date') != -1 and re.match(r'\d{4}-\d{2}-\d{2}', value):
        base_confidence += 0.15
    elif field_name.lower().find('amount') != -1 and re.search(r'[\d,]+\.?\d*', value):
        base_confidence += 0.1
    elif len(value) > 3 and value != 'N/A':
        base_confidence += 0.05
        
    return min(base_confidence, 0.99)

def format_date(date_str: str) -> str:
    """Format date string to standard format"""
    if not date_str or date_str == 'N/A':
        return date_str
    
    # Try to parse and reformat common date formats
    import re
    patterns = [
        (r'(\d{1,2})/(\d{1,2})/(\d{4})', r'\3-\1-\2'),
        (r'(\d{1,2})-(\d{1,2})-(\d{4})', r'\3-\1-\2'),
        (r'(\d{4})-(\d{1,2})-(\d{1,2})', r'\1-\2-\3')
    ]
    
    for pattern, replacement in patterns:
        if re.match(pattern, date_str):
            return re.sub(pattern, replacement, date_str)
    
    return date_str

def format_currency(amount_str: str) -> str:
    """Format currency string"""
    if not amount_str or amount_str == 'N/A':
        return amount_str
    
    # Extract numbers and format
    import re
    numbers = re.findall(r'[\d,]+\.?\d*', amount_str)
    if numbers:
        try:
            value = float(numbers[0].replace(',', ''))
            return f"${value:,.2f}"
        except:
            return amount_str
    
    return amount_str

async def update_progress(job_id: str, status: str, progress: float, message: str):
    """Update job progress and broadcast to WebSocket clients"""
    progress_data = {
        "job_id": job_id,
        "status": status,
        "progress": progress,
        "message": message,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    # Update database
    job_ref = jobs_collection.document(job_id)
    job_ref.update({'status': status, 'progress': progress})
    
    # Broadcast to WebSocket clients
    await manager.broadcast(json.dumps(progress_data))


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

@app.post("/api/batch-process/", response_model=List[JobCreationResponse])
async def batch_process_documents(background_tasks: BackgroundTasks, request: BatchProcessRequest):
    """Process multiple documents in batch"""
    if len(request.files) != len(request.file_names) or len(request.files) != len(request.file_types):
        raise HTTPException(status_code=400, detail="Files, names, and types arrays must have the same length")
    
    job_ids = []
    for i, (file_data, file_name, file_type) in enumerate(zip(request.files, request.file_names, request.file_types)):
        try:
            # Decode base64 file data
            content = base64.b64decode(file_data)
            job_id = str(uuid.uuid4())
            
            job_ref = jobs_collection.document(job_id)
            job_ref.set({
                "status": "queued", 
                "result": None, 
                "fileName": file_name,
                "createdAt": datetime.now(timezone.utc),
                "batch_id": f"batch_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
            })
            
            background_tasks.add_task(perform_ai_extraction, job_id, file_name, file_type, content)
            job_ids.append({"job_id": job_id})
            
        except Exception as e:
            logger.error(f"Failed to process file {file_name} in batch: {e}")
            continue
    
    return job_ids

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back or process client messages
            await manager.send_personal_message(f"Echo: {data}", websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/api/dashboard-stats/", response_model=DashboardStatsResponse)
async def get_dashboard_stats():
    try:
        docs = jobs_collection.stream()
        status_counts = Counter()
        doc_type_counts = Counter()
        processing_times = []
        total_confidence = 0
        confidence_count = 0
        
        for doc in docs:
            job_data = doc.to_dict()
            status = job_data.get("status")
            if status: 
                status_counts[status] += 1
                
            # Collect processing times
            if job_data.get("processing_time"):
                processing_times.append(job_data["processing_time"])
                
            # Collect confidence scores
            result = job_data.get("result", [])
            for field in result:
                if field.get("confidence"):
                    total_confidence += field["confidence"]
                    confidence_count += 1
                    
            if status in ['completed', 'completed_with_errors', 'manually_approved']:
                if result and result[0].get("field_name") == "Document Type":
                    doc_type = result[0].get("value", "unknown")
                    doc_type_counts[doc_type] += 1
                    
        total = sum(status_counts.values()) - status_counts['queued'] - status_counts['processing']
        avg_processing_time = sum(processing_times) / len(processing_times) if processing_times else 0
        accuracy_rate = total_confidence / confidence_count if confidence_count > 0 else 0
        
        return {
            "total_processed": total,
            "successful": status_counts['completed'] + status_counts['manually_approved'],
            "needs_review": status_counts['completed_with_errors'],
            "failed": status_counts['failed'],
            "doc_types": dict(doc_type_counts),
            "processing_time_avg": round(avg_processing_time, 2),
            "accuracy_rate": round(accuracy_rate, 3)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail="Could not calculate dashboard statistics.")

@app.get("/api/export-results/{job_id}")
async def export_results(job_id: str, format: str = "json"):
    """Export job results in various formats"""
    job_ref = jobs_collection.document(job_id)
    job_doc = job_ref.get()
    
    if not job_doc.exists:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job_data = job_doc.to_dict()
    
    if format == "csv":
        import csv
        import io
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Field Name", "Value", "Confidence"])
        
        for field in job_data.get("result", []):
            writer.writerow([field.get("field_name", ""), field.get("value", ""), field.get("confidence", "")])
        
        output.seek(0)
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode('utf-8')),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={job_data.get('fileName', 'results')}.csv"}
        )
    
    elif format == "json":
        return {
            "job_id": job_id,
            "file_name": job_data.get("fileName"),
            "status": job_data.get("status"),
            "created_at": job_data.get("createdAt"),
            "processing_time": job_data.get("processing_time"),
            "result": job_data.get("result", [])
        }
    
    else:
        raise HTTPException(status_code=400, detail="Unsupported format. Use 'json' or 'csv'")

@app.get("/api/templates/", response_model=List[DocumentTemplate])
async def get_document_templates():
    """Get available document templates"""
    templates = [
        {
            "template_id": "invoice_standard",
            "name": "Standard Invoice",
            "description": "Template for processing standard invoices",
            "fields": [
                {"name": "Invoice Number", "type": "text", "required": True},
                {"name": "Vendor Name", "type": "text", "required": True},
                {"name": "Customer Name", "type": "text", "required": True},
                {"name": "Invoice Date", "type": "date", "required": True},
                {"name": "Due Date", "type": "date", "required": False},
                {"name": "Total Amount", "type": "currency", "required": True},
                {"name": "Tax Amount", "type": "currency", "required": False}
            ],
            "validation_rules": {
                "date_format": "YYYY-MM-DD",
                "currency_format": "USD"
            }
        },
        {
            "template_id": "grade_report_standard",
            "name": "Grade Report",
            "description": "Template for processing academic grade reports",
            "fields": [
                {"name": "Student Name", "type": "text", "required": True},
                {"name": "Program", "type": "text", "required": True},
                {"name": "Institute", "type": "text", "required": True},
                {"name": "Academic Year", "type": "text", "required": True},
                {"name": "Enrollment No", "type": "text", "required": True},
                {"name": "SGPA", "type": "number", "required": True}
            ],
            "validation_rules": {
                "sgpa_range": [0, 10]
            }
        }
    ]
    return templates

@app.get("/")
def read_root():
    return {"message": "Welcome to the Asynchronous AI Document Processing API with Firestore."}