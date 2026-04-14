# Architectural Floor Plan Integration Strategy

## Executive Summary

This document outlines the integration strategy for combining three complementary systems into a unified Architectural Planning Platform:

1. **ArchPlan AI** (Current Workspace)**: Next.js/React web application with AI chat, 2D/3D editors, compliance checking, and cost estimation
2. **cansik/architectural-floor-plan**: Java/Kotlin desktop application with image processing algorithms for automatic room detection from floor plan images
3. **MLSTRUCT/MLStructFP**: Python library with structured data models for floor plan components and geometry utilities

---

## Architecture Overview

### Current State Analysis

#### ArchPlan AI (This Project)
- **Stack**: Next.js 15, React, TypeScript, Zustand, Three.js, Prisma
- **Strengths**: Modern web UI, AI-powered chat, real-time collaboration, compliance engine
- **Gap**: No automated floor plan image analysis capability

#### cansik/architectural-floor-plan
- **Stack**: Kotlin/Java, Gradle, OpenCV
- **Core Algorithms**:
  - Morphological cleaning (noise removal)
  - Machine Learning (Haar cascades for door/window detection)
  - Convex Hull closing (gap detection)
  - Connected Component Analysis (room detection)
- **Output**: CSV/SVG/DWG room data
- **Gap**: Desktop-only, no web integration, outdated ML approach

#### MLSTRUCT/MLStructFP
- **Stack**: Python 3.x, NumPy, geometry libraries
- **Data Models**: Room, Slab, Point, Rect, Floor, Image representations
- **Utilities**: Geometry calculations, path finding, plotting
- **Gap**: Standalone library, no API layer

---

## Integration Architecture

### Proposed System Design

```
┌─────────────────────────────────────────────────────────────────┐
│                     ARCHPLAN AI PLATFORM                         │
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │   Web UI     │    │   AI Chat    │    │  2D/3D Editor    │  │
│  │  (Next.js)   │◄──►│   (LLM)      │◄──►│  (Three.js)      │  │
│  └──────────────┘    └──────────────┘    └──────────────────┘  │
│           │                   │                    │            │
│           └───────────────────┼────────────────────┘            │
│                               │                                  │
│                  ┌────────────▼────────────┐                    │
│                  │   API Gateway Layer     │                    │
│                  │   (Next.js API Routes)  │                    │
│                  └────────────┬────────────┘                    │
│                               │                                  │
│       ┌───────────────────────┼───────────────────────┐         │
│       │                       │                       │         │
│       ▼                       ▼                       ▼         │
│  ┌─────────┐           ┌───────────┐           ┌──────────┐    │
│  │ Scanner │           │ Converter │           │ Validator│    │
│  │ Service │           │  Service  │           │  Service │    │
│  │ (Python)│           │ (Kotlin)  │           │ (TS/Node)│    │
│  └────┬────┘           └─────┬─────┘           └────┬─────┘    │
│       │                      │                      │          │
│       └──────────────────────┼──────────────────────┘          │
│                              │                                   │
│                  ┌───────────▼───────────┐                      │
│                  │   Unified Data Model  │                      │
│                  │   (Prisma + Python)   │                      │
│                  └───────────┬───────────┘                      │
│                              │                                   │
│                  ┌───────────▼───────────┐                      │
│                  │   PostgreSQL Database │                      │
│                  └───────────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Integration Components

### 1. Floor Plan Scanner Service (Python Microservice)

**Purpose**: Leverage MLStructFP data models and integrate modern ML for room detection

**Implementation**:
```python
# services/scanner-service/main.py
from fastapi import FastAPI, UploadFile, File
from MLStructFP.db._c_room import Room
from MLStructFP.utils._geometry import detect_rooms_from_image
import cv2
import numpy as np

app = FastAPI()

@app.post("/api/v1/scan")
async def scan_floor_plan(file: UploadFile = File(...)):
    """
    Process uploaded floor plan image and extract room data
    """
    # Read image
    image = await file.read()
    nparr = np.frombuffer(image, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    # Apply MLStructFP geometry utilities
    rooms = detect_rooms_from_image(img)
    
    # Return structured data
    return {
        "rooms": [room.to_dict() for room in rooms],
        "metadata": {
            "image_size": img.shape,
            "detection_confidence": 0.95
        }
    }
```

**Enhancements over original cansik project**:
- Replace Haar cascades with YOLOv8 or Detectron2 for better accuracy
- Add support for color floor plans (not just binary)
- Implement deep learning-based wall detection

### 2. Algorithm Bridge Service (Kotlin/Java)

**Purpose**: Reuse proven morphological algorithms from cansik project

**Implementation**:
```kotlin
// services/algorithm-bridge/src/main/kotlin/App.kt
class AlgorithmBridge {
    
    fun processFloorPlan(imagePath: String): FloorPlanResult {
        // Reuse cansik's morphological cleaning
        val cleaned = MorphologicalCleaning.execute(imagePath)
        
        // Apply convex hull closing
        val closed = ConvexHullClosing.execute(cleaned)
        
        // Run connected component analysis
        val rooms = ConnectedComponentAnalysis.execute(closed)
        
        return FloorPlanResult(rooms = rooms.map { it.toDTO() })
    }
}

data class FloorPlanResult(
    val rooms: List<RoomDTO>,
    val walls: List<WallDTO>,
    val doors: List<DoorDTO>,
    val windows: List<WindowDTO>
)
```

### 3. Unified Data Model (Prisma Schema Extension)

```prisma
// prisma/schema.prisma (extended)

model FloorPlan {
  id          String   @id @default(uuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  
  // Original fields
  name        String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  // New fields for scanned data
  sourceImage String?  // Path to original image
  scanStatus  ScanStatus @default(PENDING)
  rooms       Room[]
  walls       Wall[]
  doors       Door[]
  windows     Window[]
  
  // Metadata from scanning
  scanMetadata Json?  // { confidence, algorithm_version, processing_time }
}

model Room {
  id          String    @id @default(uuid())
  floorPlanId String
  floorPlan   FloorPlan @relation(fields: [floorPlanId], references: [id], onDelete: Cascade)
  
  name        String    // e.g., "Living Room", "Bedroom"
  area        Float     // in square meters
  perimeter   Float
  
  // Geometry (compatible with MLStructFP)
  points      Json      // [{x, y}, ...] polygon vertices
  centroid    Json      // {x, y}
  
  // Classification
  type        RoomType
  confidence  Float?    // ML confidence score
  
  createdAt   DateTime  @default(now())
}

enum RoomType {
  LIVING_ROOM
  BEDROOM
  KITCHEN
  BATHROOM
  DINING_ROOM
  OFFICE
  GARAGE
  HALLWAY
  UTILITY
  OTHER
}

model Wall {
  id          String    @id @default(uuid())
  floorPlanId String
  floorPlan   FloorPlan @relation(fields: [floorPlanId], references: [id], onDelete: Cascade)
  
  startPoint  Json      // {x, y}
  endPoint    Json      // {x, y}
  thickness   Float
  length      Float
  material    String?
}

model Door {
  id          String    @id @default(uuid())
  floorPlanId String
  floorPlan   FloorPlan @relation(fields: [floorPlanId], references: [id], onDelete: Cascade)
  
  position    Json      // {x, y}
  rotation    Float     // degrees
  width       Float
  height      Float
  type        String    // single, double, sliding
}

model Window {
  id          String    @id @default(uuid())
  floorPlanId String
  floorPlan   FloorPlan @relation(fields: [floorPlanId], references: [id], onDelete: Cascade)
  
  position    Json      // {x, y}
  rotation    Float
  width       Float
  height      Float
  type        String    // casement, sliding, fixed
}

enum ScanStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

---

## Implementation Roadmap

### Phase 1: Foundation (Week 1-2)

**Goals**: Set up microservices infrastructure and data models

1. **Database Schema Migration**
   - Extend Prisma schema with Room, Wall, Door, Window models
   - Create migration scripts
   - Update TypeScript types

2. **Python Scanner Service Setup**
   - Create `services/scanner-service/` directory
   - Install MLStructFP as dependency
   - Build FastAPI wrapper
   - Dockerize the service

3. **API Gateway Integration**
   - Add `/api/floorplans/scan` endpoint in Next.js
   - Implement file upload handling
   - Add progress tracking for long-running scans

### Phase 2: Algorithm Integration (Week 3-4)

**Goals**: Integrate cansik algorithms and enhance with modern ML

1. **Kotlin Service Containerization**
   - Dockerize cansik/afpars application
   - Create REST API wrapper around existing algorithms
   - Test with sample floor plan images

2. **Modern ML Enhancement**
   - Train YOLOv8 model on floor plan dataset
   - Compare accuracy with original Haar cascade approach
   - Implement hybrid approach (traditional + DL)

3. **Service Orchestration**
   - Add service discovery (Consul or Kubernetes)
   - Implement circuit breakers for external calls
   - Add retry logic with exponential backoff

### Phase 3: UI Integration (Week 5-6)

**Goals**: Seamless user experience for floor plan scanning

1. **Upload & Scan UI**
   - Drag-and-drop image upload component
   - Real-time progress indicator
   - Preview scanned results overlay on 2D editor

2. **Editor Enhancements**
   - Import scanned rooms into 2D editor
   - Auto-snap walls to detected boundaries
   - Manual correction tools for false positives

3. **AI Chat Integration**
   - "Scan this floor plan" command
   - Natural language queries about detected rooms
   - Suggestions for improvements based on compliance

### Phase 4: Production Hardening (Week 7-8)

**Goals**: Performance, security, and operational excellence

1. **Performance Optimization**
   - Implement image tiling for large floor plans
   - Add Redis caching for repeated scans
   - Background job processing with Bull/BullMQ

2. **Security**
   - Virus scanning for uploaded images
   - Rate limiting per user/IP
   - Input validation and sanitization

3. **Observability**
   - Structured logging across all services
   - Prometheus metrics for scan duration, accuracy
   - Distributed tracing with Jaeger

---

## Technical Specifications

### Service Communication

```typescript
// src/lib/services/scanner.ts
import axios from 'axios';

const SCANNER_SERVICE_URL = process.env.SCANNER_SERVICE_URL || 'http://localhost:8001';

export async function scanFloorPlan(imageBuffer: Buffer): Promise<ScanResult> {
  const formData = new FormData();
  formData.append('file', new Blob([imageBuffer]), 'floorplan.png');
  
  const response = await axios.post(`${SCANNER_SERVICE_URL}/api/v1/scan`, formData, {
    headers: formData.getHeaders(),
    timeout: 60000, // 60 second timeout
  });
  
  return response.data;
}

export interface ScanResult {
  rooms: Room[];
  walls: Wall[];
  doors: Door[];
  windows: Window[];
  metadata: {
    image_size: number[];
    detection_confidence: number;
    processing_time_ms: number;
  };
}
```

### Docker Compose Setup

```yaml
# docker-compose.yml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - SCANNER_SERVICE_URL=http://scanner:8001
      - ALGORITHM_SERVICE_URL=http://algorithm:8002
      - DATABASE_URL=postgresql://user:pass@db:5432/archplan
    depends_on:
      - scanner
      - algorithm
      - db

  scanner:
    build: ./services/scanner-service
    ports:
      - "8001:8001"
    volumes:
      - ./uploads:/app/uploads
    environment:
      - ML_MODEL_PATH=/app/models/yolov8.pt

  algorithm:
    build: ./services/algorithm-bridge
    ports:
      - "8002:8002"
    environment:
      - JAVA_OPTS=-Xmx2g

  db:
    image: postgres:15-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=archplan

volumes:
  postgres_data:
```

---

## Data Flow Examples

### Example 1: User Uploads Floor Plan Image

```
1. User drags image into ArchPlan AI web UI
2. Next.js uploads to /api/floorplans/scan endpoint
3. API Gateway forwards to Scanner Service (Python)
4. Scanner Service:
   - Preprocesses image (normalize, denoise)
   - Runs MLStructFP geometry detection
   - Calls Algorithm Service for morphological refinement
5. Algorithm Service (Kotlin):
   - Applies morphological cleaning
   - Runs convex hull closing
   - Performs connected component analysis
6. Results returned to API Gateway
7. API Gateway:
   - Stores in PostgreSQL via Prisma
   - Returns structured JSON to frontend
8. Frontend displays detected rooms in 2D editor
9. User can accept, reject, or manually adjust detections
```

### Example 2: AI Chat Query About Scanned Plan

```
1. User asks: "How many bedrooms are in this floor plan?"
2. AI Chat endpoint queries Prisma for Room entities
3. Filters by type === 'BEDROOM'
4. LLM generates natural language response
5. Response includes interactive elements:
   - "I found 3 bedrooms totaling 45m²"
   - Click to highlight bedrooms in editor
   - Suggestion: "Consider expanding the master bedroom"
```

---

## Testing Strategy

### Unit Tests

```python
# services/scanner-service/tests/test_geometry.py
def test_room_detection_accuracy():
    image = load_test_image("test_floorplan_01.png")
    rooms = detect_rooms_from_image(image)
    
    assert len(rooms) == 5
    assert rooms[0].area > 10.0  # minimum room size
    assert rooms[0].confidence > 0.8
```

```kotlin
// services/algorithm-bridge/src/test/kotlin/AlgorithmTest.kt
@Test
fun testMorphologicalCleaning() {
    val input = loadImage("noisy_plan.png")
    val result = MorphologicalCleaning.execute(input)
    
    assertTrue(result.noiseLevel < 0.05)
}
```

### Integration Tests

```typescript
// tests/integration/scan-flow.test.ts
describe('Floor Plan Scan Flow', () => {
  it('should scan image and store results', async () => {
    const imageBuffer = fs.readFileSync('test-floorplan.png');
    
    const response = await request(app)
      .post('/api/floorplans/scan')
      .attach('file', imageBuffer, 'floorplan.png')
      .expect(200);
    
    expect(response.body.rooms).toHaveLength(5);
    expect(response.body.metadata.detection_confidence).toBeGreaterThan(0.8);
    
    // Verify stored in database
    const saved = await prisma.floorPlan.findUnique({
      where: { id: response.body.id },
      include: { rooms: true }
    });
    
    expect(saved?.rooms.length).toBe(5);
  });
});
```

---

## Performance Benchmarks (Target)

| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| Scan Latency (P50) | < 5 seconds | Small floor plan (< 500KB) |
| Scan Latency (P95) | < 30 seconds | Large floor plan (< 5MB) |
| Detection Accuracy | > 90% | Compared to manual annotation |
| Concurrent Scans | 50 users | Load test with k6 |
| Memory Usage | < 512MB | Per scanner instance |

---

## Security Considerations

1. **File Upload Security**
   - Validate MIME type (image/png, image/jpeg only)
   - Scan for malware using ClamAV
   - Enforce max file size (10MB)
   - Store in isolated S3 bucket

2. **Service-to-Service Auth**
   - mTLS between microservices
   - API keys with rotation
   - JWT tokens for user context propagation

3. **Data Privacy**
   - Encrypt floor plan images at rest
   - Automatic deletion after 30 days (configurable)
   - GDPR compliance for user data

---

## Migration from Existing Systems

### From cansik/architectural-floor-plan

1. Extract core algorithms (morphological cleaning, convex hull, CCA)
2. Wrap in Docker container with REST API
3. Keep as optional "legacy mode" for comparison
4. Gradually phase out in favor of modern ML approach

### From MLSTRUCT/MLStructFP

1. Import Python package as dependency
2. Use data models for internal representation
3. Extend with additional fields (confidence, metadata)
4. Contribute improvements back to upstream

---

## Success Metrics

- **Adoption**: 80% of users utilize auto-scan feature within 3 months
- **Accuracy**: > 90% room detection accuracy on standard floor plans
- **Performance**: P95 latency < 30 seconds for 95% of scans
- **User Satisfaction**: NPS score increase by 20 points
- **Cost Reduction**: 50% reduction in manual floor plan creation time

---

## Risks and Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Poor ML accuracy on diverse floor plans | High | Medium | Hybrid approach, manual override, continuous training |
| High compute costs for image processing | Medium | High | Auto-scaling, spot instances, caching |
| Integration complexity delays launch | Medium | Medium | Phased rollout, feature flags |
| Licensing issues with reused code | High | Low | Review licenses (MIT, Apache), legal clearance |

---

## Conclusion

This integration strategy combines the strengths of three complementary systems:
- **ArchPlan AI**: Modern web platform with AI capabilities
- **cansik**: Proven morphological algorithms
- **MLStructFP**: Structured data models

The result is a unified platform that offers automated floor plan analysis with state-of-the-art accuracy while maintaining the flexibility for manual adjustments and AI-assisted design.
