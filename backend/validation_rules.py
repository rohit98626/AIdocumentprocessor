# validation_rules.py
# This file contains the data validation and enrichment logic for our system.
# Each function validates a specific document type.

import logging
from typing import List, Dict, Any, Tuple

# --- Logging Setup ---
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def validate_invoice(extracted_data: List[Dict[str, Any]]) -> Tuple[bool, List[str]]:
    """
    Validates the extracted data for a document classified as an 'invoice'.

    Args:
        extracted_data: A list of dictionaries, where each dict represents an extracted field.

    Returns:
        A tuple containing:
        - A boolean indicating if validation passed.
        - A list of error messages.
    """
    errors = []
    is_valid = True
    
    # Convert list to a dictionary for easier access
    data_map = {item['field_name']: item['value'] for item in extracted_data}
    
    logger.info(f"Running validation for invoice with data: {data_map}")

    # Rule 1: Check for the presence of essential fields
    required_fields = ['Total Amount', 'Invoice Date']
    for field in required_fields:
        if not data_map.get(field):
            errors.append(f"Missing required field: '{field}'")
            is_valid = False

    # Rule 2: Validate data formats (simple example)
    # In a real system, you would use robust date and currency parsing libraries.
    if 'Invoice Date' in data_map and data_map['Invoice Date']:
        # Simple check: does it look like a date (YYYY-MM-DD)?
        import re
        if not re.match(r'\d{4}-\d{2}-\d{2}', data_map['Invoice Date']):
            errors.append(f"Invalid format for 'Invoice Date': '{data_map['Invoice Date']}'. Expected YYYY-MM-DD.")
            is_valid = False
            
    if 'Total Amount' in data_map and data_map['Total Amount']:
        # Simple check: does it contain a number?
        if not any(char.isdigit() for char in data_map['Total Amount']):
            errors.append(f"Invalid format for 'Total Amount': '{data_map['Total Amount']}'. Expected a currency value.")
            is_valid = False

    return is_valid, errors


def validate_grade_report(extracted_data: List[Dict[str, Any]]) -> Tuple[bool, List[str]]:
    """
    Validates the extracted data for a document classified as a 'grade_report'.
    """
    errors = []
    is_valid = True
    data_map = {item['field_name']: item['value'] for item in extracted_data}
    
    logger.info(f"Running validation for grade report with data: {data_map}")

    # Rule 1: Check for SGPA field
    if not data_map.get('SGPA'):
        errors.append("Missing required field: 'SGPA'")
        is_valid = False
    else:
        # Rule 2: Check if SGPA is a valid number
        try:
            sgpa_value = float(data_map['SGPA'])
            if not (0.0 <= sgpa_value <= 10.0):
                errors.append(f"SGPA value '{sgpa_value}' is out of the valid range (0-10).")
                is_valid = False
        except (ValueError, TypeError):
            errors.append(f"Invalid format for 'SGPA': '{data_map['SGPA']}'. Expected a number.")
            is_valid = False
            
    return is_valid, errors

# --- Main Validator Function ---
# This function acts as a router to the correct validation logic based on document type.
def run_validation(doc_type: str, extracted_data: List[Dict[str, Any]]) -> Tuple[bool, List[str]]:
    """
    Selects and runs the appropriate validator based on the document type.
    """
    # Normalize the doc_type string to match our function names
    normalized_doc_type = doc_type.replace(" ", "_").lower()
    
    validator_func = {
        "invoice": validate_invoice,
        "grade_report": validate_grade_report,
    }.get(normalized_doc_type)

    if validator_func:
        return validator_func(extracted_data)
    else:
        # If no specific validator exists, we consider it valid by default.
        logger.warning(f"No specific validator found for document type: '{doc_type}'. Skipping validation.")
        return True, []

