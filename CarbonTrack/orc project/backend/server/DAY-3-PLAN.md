# Day 3: Core Carbon Footprint Tracking

## Objective
Implement the core CarbonTrack receipt and carbon footprint tracking functionality with carbon emission calculations.

## Files Created

### Models
- `src/models/Receipt.ts` - Receipt model with embedded items and carbon footprint tracking

### Services
- `src/services/receipt.service.ts` - Receipt CRUD business logic, pagination, filtering, and statistics
- `src/services/carbon.service.ts` - Carbon footprint calculation service

### Controllers
- `src/controllers/receipt.controller.ts` - Receipt API request handlers with validation

### Routes
- `src/routes/receipt.routes.ts` - Receipt endpoint definitions (all protected)

### Utilities
- `src/utils/carbon-calculator.ts` - Carbon emission factor database and calculation utilities

## Files Modified

- `src/app.ts` - Registered receipt routes

## Architecture

```
Routes (JWT Protected)
  ↓
Controllers (Validation + HTTP handling)
  ↓
Services (Business logic + Carbon calculation)
  ↓
Models (MongoDB + Embedded items)
  ↓
MongoDB
```

### Data Structure

```typescript
Receipt {
  userId: ObjectId (reference to User)
  merchant: string
  date: Date
  total: number
  category: enum [groceries, transport, electronics, clothing, dining, utilities, other]
  items: [
    {
      name: string
      quantity: number
      price: number
      category: string
      carbonFootprint: number (kg CO2e)
    }
  ]
  totalCarbonFootprint: number (kg CO2e)
  createdAt: Date
  updatedAt: Date
}
```

**Design Decision**: Items are embedded within receipts (not a separate collection) because:
- Items represent purchased products specific to a receipt
- Items have no independent existence outside their receipt
- Simplifies queries and carbon calculation
- Better performance for typical use cases

## API Endpoints

### Receipt Management (All Protected - Require JWT)

#### 1. Create Receipt
```
POST /api/receipts
Headers: Authorization: Bearer <token>
Body: {
  merchant: string (required)
  date: ISO date string (required)
  total: number >= 0 (required)
  category: string (required) - one of: groceries, transport, electronics, clothing, dining, utilities, other
  items: [
    {
      name: string (required)
      quantity: number > 0 (required)
      price: number >= 0 (required)
      category: string (required)
    }
  ] (required, must not be empty)
}

Response 201: {
  success: true
  message: "Receipt created successfully"
  data: {
    receipt: { ... }
    carbonFootprint: {
      totalCO2: number (kg CO2e)
      itemBreakdown: [
        { name, category, quantity, carbonFootprint }
      ]
    }
  }
}

Errors:
- 400: Validation errors (missing fields, invalid values)
- 401: Unauthorized (no token or invalid token)
- 500: Server error
```

#### 2. Get All User Receipts
```
GET /api/receipts
Headers: Authorization: Bearer <token>
Query Parameters (optional):
  - page: number (default: 1)
  - limit: number (default: 10)
  - category: string (filter by category)
  - startDate: ISO date (filter receipts >= this date)
  - endDate: ISO date (filter receipts <= this date)

Response 200: {
  success: true
  data: {
    receipts: [...]
    pagination: {
      page: number
      limit: number
      total: number
      pages: number
    }
    totalCarbonFootprint: number (kg CO2e for filtered results)
  }
}

Errors:
- 400: Invalid pagination parameters
- 401: Unauthorized
- 500: Server error
```

#### 3. Get Single Receipt
```
GET /api/receipts/:id
Headers: Authorization: Bearer <token>

Response 200: {
  success: true
  data: {
    receipt: { ... }
    carbonFootprint: {
      totalCO2: number
      itemBreakdown: [...]
    }
  }
}

Errors:
- 401: Unauthorized
- 404: Receipt not found or does not belong to user
- 500: Server error
```

#### 4. Update Receipt
```
PUT /api/receipts/:id
Headers: Authorization: Bearer <token>
Body: (partial update allowed) {
  merchant?: string
  date?: ISO date string
  total?: number
  category?: string
  items?: [...]
}

Response 200: {
  success: true
  message: "Receipt updated successfully"
  data: {
    receipt: { ... }
    carbonFootprint: { ... } (recalculated if items changed)
  }
}

Errors:
- 400: Validation errors
- 401: Unauthorized
- 404: Receipt not found or user does not have permission
- 500: Server error
```

#### 5. Delete Receipt
```
DELETE /api/receipts/:id
Headers: Authorization: Bearer <token>

Response 200: {
  success: true
  message: "Receipt deleted successfully"
}

Errors:
- 401: Unauthorized
- 404: Receipt not found or user does not have permission
- 500: Server error
```

#### 6. Get Carbon Summary Statistics
```
GET /api/receipts/stats/summary
Headers: Authorization: Bearer <token>
Query Parameters (optional):
  - period: "week" | "month" | "year" | "all" (default: "month")

Response 200: {
  success: true
  data: {
    totalCO2: number (kg CO2e)
    receiptCount: number
    averageCO2PerReceipt: number
    topCategories: [
      {
        category: string
        co2: number
        percentage: number
      }
    ]
    timeline: [
      {
        date: string (ISO date)
        co2: number
      }
    ]
  }
}

Errors:
- 400: Invalid period parameter
- 401: Unauthorized
- 500: Server error
```

### Preserved Endpoints (Day 1 & Day 2)
```
GET /api/health              - Health check (public) ✅
POST /api/auth/register      - User registration (public) ✅
POST /api/auth/login         - User login (public) ✅
GET /api/users/me            - Get user profile (protected) ✅
```

## Carbon Calculation System

### MVP Emission Factors

**IMPORTANT DISCLAIMER**: The emission factors used in this MVP are **estimated values for demonstration purposes**. These values are **NOT scientifically validated** and should be replaced with accurate data from reputable sources such as:
- EPA (Environmental Protection Agency)
- DEFRA (UK Department for Environment, Food & Rural Affairs)
- Academic research institutions
- Carbon footprint databases

### Emission Factor Categories

#### Food - Meat & Fish (High Emissions)
- Beef: 27.0 kg CO2e/kg
- Lamb: 24.0 kg CO2e/kg
- Pork: 7.2 kg CO2e/kg
- Chicken: 6.1 kg CO2e/kg
- Turkey: 10.9 kg CO2e/kg
- Fish: 5.4 kg CO2e/kg
- Seafood: 5.5 kg CO2e/kg
- Meat (generic): 15.0 kg CO2e/kg

#### Food - Dairy (Medium-High Emissions)
- Cheese: 13.5 kg CO2e/kg
- Milk: 1.9 kg CO2e/kg
- Butter: 12.1 kg CO2e/kg
- Yogurt: 2.2 kg CO2e/kg
- Dairy (generic): 5.0 kg CO2e/kg
- Eggs: 4.5 kg CO2e/kg

#### Food - Plant-based (Low Emissions)
- Vegetables: 0.4 kg CO2e/kg
- Fruits: 0.5 kg CO2e/kg
- Grains: 0.7 kg CO2e/kg
- Rice: 2.7 kg CO2e/kg
- Bread: 1.6 kg CO2e/kg
- Pasta: 1.5 kg CO2e/kg
- Beans: 0.9 kg CO2e/kg
- Lentils: 0.9 kg CO2e/kg
- Nuts: 0.3 kg CO2e/kg
- Tofu: 2.0 kg CO2e/kg

#### Beverages
- Coffee: 0.5 kg CO2e/kg
- Tea: 0.1 kg CO2e/kg
- Juice: 0.7 kg CO2e/kg
- Soda: 0.3 kg CO2e/kg
- Water: 0.0 kg CO2e/liter
- Beer: 0.5 kg CO2e/liter
- Wine: 1.3 kg CO2e/liter

#### Electronics (per item, not per kg)
- Phone: 50.0 kg CO2e
- Laptop: 200.0 kg CO2e
- Tablet: 100.0 kg CO2e
- Monitor: 150.0 kg CO2e
- Keyboard: 20.0 kg CO2e
- Mouse: 10.0 kg CO2e
- Electronics (generic): 80.0 kg CO2e

#### Clothing (per item)
- Shirt: 5.0 kg CO2e
- Pants: 10.0 kg CO2e
- Dress: 15.0 kg CO2e
- Shoes: 13.0 kg CO2e
- Jacket: 20.0 kg CO2e
- Clothing (generic): 10.0 kg CO2e

#### Transport (per liter)
- Fuel/Gasoline: 2.3 kg CO2e/liter
- Diesel: 2.7 kg CO2e/liter
- Transport (generic): 2.5 kg CO2e/liter

#### Utilities
- Electricity: 0.5 kg CO2e/kWh
- Gas: 0.2 kg CO2e/unit
- Utilities (generic): 0.3 kg CO2e/unit

#### Default Fallback
- Other: 1.0 kg CO2e/unit
- Default: 1.0 kg CO2e/unit

### Calculation Formula

```
Item Carbon Footprint = Quantity × Emission Factor

Total Receipt Carbon Footprint = Sum of all item carbon footprints
```

### Example Calculation

```javascript
// Purchase: 1kg beef, 2 liters milk
Items:
  - Beef: 1 × 27.0 = 27.0 kg CO2e
  - Milk: 2 × 1.9 = 3.8 kg CO2e

Total: 27.0 + 3.8 = 30.8 kg CO2e
```

The calculation is:
- **Deterministic**: Same inputs always produce same outputs
- **Centralized**: All factors in `utils/carbon-calculator.ts`
- **Easily Modifiable**: Can update factors without changing business logic
- **Transparent**: Factors are documented and accessible

## Security Implementation

### Authentication & Authorization

1. **JWT Required**: All receipt endpoints require valid JWT token
   - Implemented via `authenticate` middleware
   - Token verified before any receipt operation

2. **User Ownership**: Every receipt belongs to a user
   - `userId` field references authenticated user
   - Receipts created with `req.user.id` from JWT

3. **Read Protection**: Users can only read their own receipts
   - All queries filter by `userId`
   - Returns 404 if receipt not found or belongs to another user

4. **Update Protection**: Users can only update their own receipts
   - Update queries include `userId` filter
   - Returns 404 if not found or not owner

5. **Delete Protection**: Users can only delete their own receipts
   - Delete queries include `userId` filter
   - Returns 404 if not found or not owner

6. **Appropriate HTTP Status Codes**:
   - 401: Unauthorized (no token or invalid token)
   - 403: Forbidden (handled as 404 to not reveal existence)
   - 404: Not found or not owner (security through obscurity)

### Data Isolation

- MongoDB queries always include `userId` filter
- No cross-user data leakage possible
- Indexes on `userId` for performance

## Validation Rules

### Receipt Validation
- ✅ merchant: required, string, trimmed
- ✅ date: required, valid date
- ✅ total: required, number >= 0
- ✅ category: required, enum validation
- ✅ items: required, array, minimum 1 item

### Item Validation
- ✅ name: required, string, trimmed
- ✅ quantity: required, number > 0
- ✅ price: required, number >= 0
- ✅ category: required, string, trimmed, lowercase

### Pagination Validation
- ✅ page: optional, positive integer, default 1
- ✅ limit: optional, positive integer, default 10

### Query Parameter Validation
- ✅ category: optional, string
- ✅ startDate: optional, valid ISO date
- ✅ endDate: optional, valid ISO date
- ✅ period: optional, enum [week, month, year, all]

## Database Indexes

```typescript
// Compound index for efficient user queries
{ userId: 1, date: -1 }

// Compound index for category filtering
{ userId: 1, category: 1 }

// Single index for user lookup
{ userId: 1 }

// Single index for date range queries
{ date: 1 }
```

These indexes optimize:
- User receipt retrieval
- Date range filtering
- Category filtering
- Pagination queries

## Testing Checklist

### Build & Compilation
- [x] TypeScript build passes (0 errors)
- [x] All files compile to dist/
- [x] No type errors in VSCode

### Day 1 & Day 2 Preservation
- [ ] GET /api/health still works
- [ ] POST /api/auth/register still works
- [ ] POST /api/auth/login still works
- [ ] GET /api/users/me still works

### Create Receipt
- [ ] Create with valid data returns 201
- [ ] Carbon footprint calculated correctly
- [ ] Items stored with individual carbon footprints
- [ ] Total carbon footprint calculated
- [ ] Missing merchant returns 400
- [ ] Missing date returns 400
- [ ] Missing total returns 400
- [ ] Missing category returns 400
- [ ] Missing items returns 400
- [ ] Empty items array returns 400
- [ ] Negative total returns 400
- [ ] Zero quantity returns 400
- [ ] Negative price returns 400
- [ ] Invalid category returns 400
- [ ] No token returns 401

### Get All Receipts
- [ ] Get all receipts returns 200
- [ ] Pagination works correctly
- [ ] Returns only user's receipts
- [ ] Category filter works
- [ ] Date range filter works
- [ ] Total carbon footprint calculated
- [ ] No token returns 401

### Get Single Receipt
- [ ] Get own receipt returns 200
- [ ] Get other user's receipt returns 404
- [ ] Get non-existent receipt returns 404
- [ ] Carbon footprint included in response
- [ ] No token returns 401

### Update Receipt
- [ ] Update own receipt returns 200
- [ ] Update other user's receipt returns 404
- [ ] Carbon footprint recalculated if items changed
- [ ] Partial update works
- [ ] Invalid data returns 400
- [ ] No token returns 401

### Delete Receipt
- [ ] Delete own receipt returns 200
- [ ] Delete other user's receipt returns 404
- [ ] Receipt actually removed from database
- [ ] No token returns 401

### Carbon Summary
- [ ] Summary returns correct statistics
- [ ] Different periods work (week, month, year, all)
- [ ] Top categories calculated correctly
- [ ] Timeline generated correctly
- [ ] No token returns 401

### Carbon Calculation
- [ ] Beef has high emission factor
- [ ] Vegetables have low emission factor
- [ ] Unknown categories use default factor
- [ ] Quantity multiplier works correctly
- [ ] Total matches sum of items

## Limitations & Future Improvements

### Current MVP Limitations

1. **Emission Factors**:
   - Not scientifically validated
   - Generic approximations
   - Need replacement with real data
   - No regional variations
   - No seasonal variations

2. **Carbon Calculation**:
   - Simple multiplication only
   - No supply chain emissions
   - No transportation emissions
   - No packaging emissions
   - No storage/refrigeration emissions

3. **Receipt Processing**:
   - Manual entry only (no OCR yet)
   - No receipt image storage
   - No receipt validation against actual products
   - No product database integration

4. **Analytics**:
   - Basic statistics only
   - No comparison with averages
   - No goal setting
   - No reduction recommendations
   - No carbon offset suggestions

### Planned Improvements (Future Days)

#### Day 4+:
- Integration with Atharva's AI/OCR service for automated receipt scanning
- Receipt image upload and storage
- Product database for accurate emission data
- More sophisticated carbon calculation algorithms
- Carbon reduction recommendations
- User goals and tracking
- Comparison with regional/national averages
- Carbon offset marketplace integration
- Export receipts to PDF/CSV
- Receipt sharing and social features

## Dependencies

No new dependencies added for Day 3. Uses existing:
- express
- mongoose
- jsonwebtoken (for authentication)
- bcryptjs (for passwords)

## Day 3 Success Criteria

✅ All criteria must be met:

- [x] TypeScript build passes with 0 errors
- [x] Receipt model created with embedded items
- [x] Carbon calculator utility implemented
- [x] Carbon service implemented
- [x] Receipt service implemented with CRUD operations
- [x] Receipt controller implemented with validation
- [x] Receipt routes implemented (all protected)
- [x] Routes registered in app.ts
- [ ] All Day 1 & Day 2 endpoints still work
- [ ] Create receipt works (201)
- [ ] Get all receipts works with pagination (200)
- [ ] Get single receipt works (200)
- [ ] Update receipt works (200)
- [ ] Delete receipt works (200)
- [ ] Get carbon summary works (200)
- [ ] Authentication required for all receipt endpoints
- [ ] User ownership enforced (no cross-user access)
- [ ] Validation returns appropriate 400 errors
- [ ] Carbon calculation produces realistic values
- [ ] MongoDB stores receipts correctly
- [ ] Documentation complete

## Next Steps (Day 4+)

After Day 3 is verified and pushed:

1. **Receipt Image Upload**
   - Add image storage (local or cloud)
   - Receipt image model/fields
   - Image upload endpoint

2. **AI/OCR Integration**
   - Connect to Atharva's AI/OCR service
   - Automatic receipt data extraction
   - Receipt verification workflow

3. **Enhanced Carbon Calculation**
   - Product database integration
   - More accurate emission factors
   - Supply chain emissions
   - Transportation emissions

4. **Analytics & Insights**
   - Carbon reduction recommendations
   - Goal setting and tracking
   - Comparison with averages
   - Progress visualization

5. **Frontend Integration**
   - Receipt list UI
   - Receipt creation form
   - Carbon dashboard
   - Charts and graphs

## Notes

- Day 1 and Day 2 functionality completely preserved
- All receipt operations require JWT authentication
- User ownership strictly enforced at database query level
- Carbon calculation is deterministic and documented
- Emission factors are MVP placeholders for demonstration
- Architecture follows existing patterns (Routes → Controllers → Services → Models)
- MongoDB indexes optimize common query patterns
- Ready for Day 4 OCR/AI integration

---

**Day 3 Status**: Implementation Complete - Ready for Testing
**Author**: Amit Chauhan
**Date**: August 9, 2026
