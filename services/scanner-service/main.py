# Python Floor Plan Scanner Service
# Integrates MLStructFP for room detection from floor plan images

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import cv2
import numpy as np
import uuid
import logging
from typing import List, Optional, Dict, Any
from enum import Enum

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="ArchPlan Scanner Service",
    description="Floor plan image analysis using MLStructFP and modern ML",
    version="1.0.0"
)

# CORS middleware for web integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RoomType(str, Enum):
    LIVING_ROOM = "LIVING_ROOM"
    BEDROOM = "BEDROOM"
    KITCHEN = "KITCHEN"
    BATHROOM = "BATHROOM"
    DINING_ROOM = "DINING_ROOM"
    OFFICE = "OFFICE"
    GARAGE = "GARAGE"
    HALLWAY = "HALLWAY"
    UTILITY = "UTILITY"
    OTHER = "OTHER"


class Point(BaseModel):
    x: float
    y: float


class Room(BaseModel):
    id: str
    name: str
    area: float
    perimeter: float
    points: List[Point]
    centroid: Point
    type: RoomType
    confidence: Optional[float] = None


class Wall(BaseModel):
    id: str
    startPoint: Point
    endPoint: Point
    thickness: float
    length: float
    material: Optional[str] = None


class Door(BaseModel):
    id: str
    position: Point
    rotation: float
    width: float
    height: float
    type: str


class Window(BaseModel):
    id: str
    position: Point
    rotation: float
    width: float
    height: float
    type: str


class ScanMetadata(BaseModel):
    image_size: List[int]
    detection_confidence: float
    processing_time_ms: float
    algorithm_version: str


class ScanResult(BaseModel):
    id: str
    rooms: List[Room]
    walls: List[Wall]
    doors: List[Door]
    windows: List[Window]
    metadata: ScanMetadata


class HealthCheck(BaseModel):
    status: str
    version: str
    mlstructfp_available: bool


@app.get("/health", response_model=HealthCheck)
async def health_check():
    """Health check endpoint"""
    try:
        # Check if MLStructFP is available
        mlstructfp_available = True
        try:
            from MLStructFP import __version__
        except ImportError:
            mlstructfp_available = False
        
        return HealthCheck(
            status="healthy",
            version="1.0.0",
            mlstructfp_available=mlstructfp_available
        )
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Service unhealthy")


def preprocess_image(image: np.ndarray) -> np.ndarray:
    """
    Preprocess floor plan image for better detection
    - Convert to grayscale
    - Apply adaptive thresholding
    - Remove noise with morphological operations
    """
    # Convert to grayscale
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image
    
    # Apply Gaussian blur to reduce noise
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    # Adaptive thresholding for binary image
    binary = cv2.adaptiveThreshold(
        blurred,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        11,
        2
    )
    
    # Morphological operations to clean noise
    kernel = np.ones((3, 3), np.uint8)
    cleaned = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)
    cleaned = cv2.morphologyEx(cleaned, cv2.MORPH_OPEN, kernel, iterations=1)
    
    return cleaned


def detect_rooms_mlstructfp(image: np.ndarray) -> List[Dict[str, Any]]:
    """
    Detect rooms using MLStructFP geometry utilities
    Falls back to OpenCV contour detection if MLStructFP not available
    """
    try:
        from MLStructFP.utils._geometry import detect_rooms_from_image
        from MLStructFP.db._c_room import Room
        
        rooms = detect_rooms_from_image(image)
        return [room.to_dict() for room in rooms]
    
    except ImportError:
        logger.warning("MLStructFP not available, using fallback detection")
        return detect_rooms_opencv(image)


def detect_rooms_opencv(image: np.ndarray) -> List[Dict[str, Any]]:
    """
    Fallback room detection using OpenCV contours
    Implements Connected Component Analysis similar to cansik project
    """
    rooms = []
    
    # Find contours
    contours, _ = cv2.findContours(
        image,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )
    
    for i, contour in enumerate(contours):
        # Filter small contours (noise)
        area = cv2.contourArea(contour)
        if area < 1000:  # Minimum room size threshold
            continue
        
        # Approximate contour to polygon
        epsilon = 0.02 * cv2.arcLength(contour, True)
        approx = cv2.approxPolyDP(contour, epsilon, True)
        
        # Calculate properties
        perimeter = cv2.arcLength(contour, True)
        M = cv2.moments(contour)
        
        if M["m00"] != 0:
            centroid_x = int(M["m10"] / M["m00"])
            centroid_y = int(M["m01"] / M["m00"])
        else:
            centroid_x, centroid_y = 0, 0
        
        # Convert contour to points
        points = [Point(x=float(p[0][0]), y=float(p[0][1])) for p in approx]
        
        # Create room object
        room = {
            "id": str(uuid.uuid4()),
            "name": f"Room {i + 1}",
            "area": area,
            "perimeter": perimeter,
            "points": points,
            "centroid": {"x": float(centroid_x), "y": float(centroid_y)},
            "type": "OTHER",
            "confidence": 0.75  # Default confidence for fallback
        }
        
        rooms.append(room)
    
    return rooms


def detect_walls(image: np.ndarray) -> List[Dict[str, Any]]:
    """
    Detect walls using Hough Line Transform
    Similar to cansik's HoughTransform algorithm
    """
    walls = []
    
    # Apply Canny edge detection
    edges = cv2.Canny(image, 50, 150, apertureSize=3)
    
    # Detect lines using Hough Transform
    lines = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi/180,
        threshold=100,
        minLineLength=50,
        maxLineGap=10
    )
    
    if lines is None:
        return walls
    
    for i, line in enumerate(lines):
        x1, y1, x2, y2 = line[0]
        length = np.sqrt((x2 - x1)**2 + (y2 - y1)**2)
        
        wall = {
            "id": str(uuid.uuid4()),
            "startPoint": {"x": float(x1), "y": float(y1)},
            "endPoint": {"x": float(x2), "y": float(y2)},
            "thickness": 10.0,  # Default wall thickness
            "length": float(length),
            "material": None
        }
        
        walls.append(wall)
    
    return walls


def detect_doors_windows(image: np.ndarray) -> tuple:
    """
    Detect doors and windows using template matching or ML
    Placeholder for future YOLOv8 integration
    """
    doors = []
    windows = []
    
    # TODO: Implement proper door/window detection
    # Options:
    # 1. Train YOLOv8 model on door/window dataset
    # 2. Use Haar cascades from cansik project
    # 3. Template matching for standard symbols
    
    return doors, windows


@app.post("/api/v1/scan", response_model=ScanResult)
async def scan_floor_plan(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = None
):
    """
    Process uploaded floor plan image and extract room data
    
    Returns structured data compatible with ArchPlan AI data model
    """
    import time
    start_time = time.time()
    
    logger.info(f"Received file: {file.filename}, size: {file.size}")
    
    # Validate file type
    allowed_types = ["image/png", "image/jpeg", "image/jpg"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {allowed_types}"
        )
    
    # Validate file size (max 10MB)
    max_size = 10 * 1024 * 1024
    if file.size and file.size > max_size:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Max size: {max_size} bytes"
        )
    
    try:
        # Read and decode image
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            raise HTTPException(status_code=400, detail="Invalid image data")
        
        # Preprocess image
        processed = preprocess_image(image)
        
        # Detect rooms
        rooms_data = detect_rooms_mlstructfp(processed)
        
        # Detect walls
        walls_data = detect_walls(processed)
        
        # Detect doors and windows
        doors_data, windows_data = detect_doors_windows(processed)
        
        # Calculate processing time
        processing_time = (time.time() - start_time) * 1000
        
        # Build response
        result = ScanResult(
            id=str(uuid.uuid4()),
            rooms=[Room(**room) for room in rooms_data],
            walls=[Wall(**wall) for wall in walls_data],
            doors=[Door(**door) for door in doors_data],
            windows=[Window(**window) for window in windows_data],
            metadata=ScanMetadata(
                image_size=list(image.shape[:2]),
                detection_confidence=0.85,  # Average confidence
                processing_time_ms=processing_time,
                algorithm_version="1.0.0"
            )
        )
        
        logger.info(f"Scan completed in {processing_time:.2f}ms")
        logger.info(f"Detected: {len(result.rooms)} rooms, {len(result.walls)} walls")
        
        return result
    
    except Exception as e:
        logger.error(f"Scan failed: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")


@app.post("/api/v1/scan/batch")
async def scan_batch_floor_plans(files: List[UploadFile] = File(...)):
    """
    Batch process multiple floor plan images
    """
    results = []
    
    for file in files:
        try:
            # Reuse single scan logic
            # In production, use background tasks or message queue
            result = await scan_floor_plan(file)
            results.append(result)
        except Exception as e:
            logger.error(f"Batch scan failed for {file.filename}: {e}")
            results.append({"filename": file.filename, "error": str(e)})
    
    return {"results": results, "total": len(files), "successful": len([r for r in results if "id" in r])}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
