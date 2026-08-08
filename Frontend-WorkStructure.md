# 🌱 SPP Project — Frontend Work Structure

## 📁 Main Project Folder

**Vibe Coders Project/**

The frontend work will be divided into separate component/tab folders so that both members can work independently without interfering with each other's files.

---

## 👤 Frontend Member 1 — **Hardik Sawant**

**Components:** Dashboard, Upload & AI Assistant

### 📂 Dashboard/

Contains everything related to the **Dashboard tab**.

**Files:**

* `dashboard.html` — Dashboard layout/structure
* `dashboard.css` — Dashboard styling

**Main UI sections:**

* Carbon footprint overview
* Total CO₂ emissions
* Recent activity/receipts
* Carbon score
* Quick statistics
* Navigation/actions

---

### 📂 Upload/

Contains everything related to the **Receipt Upload tab**.

**Files:**

* `upload.html` — Upload page layout
* `upload.css` — Upload page styling

**Main UI sections:**

* Receipt image upload
* Drag & drop area
* Upload button
* OCR processing/loading state
* Extracted receipt information
* Carbon footprint result
* Error/success states

---

### 📂 AI-Assistant/

Contains the **AI Assistant / Chatbot integration**.

**Files:**

* `ai-assistant.html` — Chatbot UI/layout
* `ai-assistant.css` — Chatbot styling
* `ai-assistant.js` — Chatbot interaction/integration

**Main features:**

* Chat interface
* User/AI message bubbles
* Typing indicator
* Send button
* AI responses
* Carbon-footprint-related queries
* Integration with the AI backend/API

---

## 👤 Frontend Member 2 — **Falak Ansari**

**Components:** Analytics, History & Eco-Tips

### 📂 Analytics/

Contains everything related to the **Analytics tab**.

**Files:**

* `analytics.html` — Analytics layout
* `analytics.css` — Analytics styling

**Main UI sections:**

* Carbon footprint trends
* Weekly/monthly statistics
* Category-wise emissions
* Charts/graphs
* Comparison data
* Environmental impact summary

---

### 📂 History/

Contains everything related to the **Receipt History tab**.

**Files:**

* `history.html` — History page layout
* `history.css` — History styling

**Main UI sections:**

* Previous receipts
* Receipt cards/list
* Date & store information
* Carbon footprint per receipt
* Search/filter options
* Receipt details

---

### 📂 Eco-Tips/

Contains everything related to the **Eco-Tips tab**.

**Files:**

* `eco-tips.html` — Eco-Tips layout
* `eco-tips.css` — Eco-Tips styling

**Main UI sections:**

* Daily/featured eco-tip
* Sustainable shopping suggestions
* Carbon reduction tips
* Categories of environmental tips
* Tip cards/content sections

---

# 📌 Folder Structure

```text
Vibe Coders Project/
│
├── Dashboard/
│   ├── dashboard.html
│   └── dashboard.css
│
├── Upload/
│   ├── upload.html
│   └── upload.css
│
├── AI-Assistant/
│   ├── ai-assistant.html
│   ├── ai-assistant.css
│   └── ai-assistant.js
│
├── Analytics/
│   ├── analytics.html
│   └── analytics.css
│
├── History/
│   ├── history.html
│   └── history.css
│
└── Eco-Tips/
    ├── eco-tips.html
    └── eco-tips.css
```

## ⚙️ Development Guidelines

* Each member should **work only inside their assigned component folders**.
* Keep HTML, CSS and JS files organized inside the respective component folder.
* Maintain the same **Futuristic Eco-Tech visual theme** throughout all tabs.
* Use consistent:

  * Typography
  * Spacing
  * Border radius
  * Buttons
  * Cards
  * Icons
  * Colors
  * Hover/transition effects
* Do not modify another member's component without discussing it first.
* Keep component-specific CSS separated to avoid styling conflicts.
* Once a component is completed, test it before committing.
* Use clear commit messages describing the component/work completed.

### 🔹 Work Distribution

| Member            | Components                        |
| ----------------- | --------------------------------- |
| **Hardik Sawant** | Dashboard + Upload + AI Assistant |
| **Falak Ansari**  | Analytics + History + Eco-Tips    |

**Goal:** Build each component independently first, then integrate all six tabs into the final frontend while maintaining one consistent UI/UX.
