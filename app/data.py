"""Portfolio content configuration for Shreyansh Sahu.

Centralized dataset with personal details, projects (DocuMind, Expenses Tracker & Ola Dashboard), skills, and education.
"""

PORTFOLIO_DATA = {
    "profile": {
        "name": "Shreyansh Sahu",
        "initials": "SS",
        "title": "Full-Stack Web Developer & AI Engineer",
        "subtitle": "MCA Student • Specialized in Next.js, PostgreSQL & AI Solutions",
        "badge": "Available for Full-Stack & AI Roles",
        "tagline": "Building intelligent, scalable web applications, financial dashboards, and modern architectures.",
        "bio": (
            "Motivated Full-Stack Web Developer and MCA student with hands-on experience building scalable web applications "
            "and AI-powered solutions using Next.js, React, Node.js, PostgreSQL (pgvector), and modern AI architectures. "
            "Skilled in component architecture, RAG workflows, vector similarity search, and clean coding principles. "
            "Passionate about building intelligent, production-ready applications."
        ),
        "location": "Indore, Madhya Pradesh, India",
        "phone": "+91-9752387516",
        "email": "shreyanshsahu1319@gmail.com",
        "hero_image": "/assets/images/my-image-hero-section.png",
        "hero_background": "/assets/images/hero-background-img.jpg",
        "social": {
            "github": "https://github.com/shadow190202",
            "linkedin": "https://linkedin.com/in/shreyansh-sahu-9503a0325",
            "email": "mailto:shreyanshsahu1319@gmail.com",
            "phone": "tel:+919752387516"
        },
        "quick_highlights": [
            {
                "tag": "Featured Live App",
                "title": "DocuMind",
                "short_desc": "AI Document Intelligence & RAG platform with multi-format ingestion and citations.",
                "link": "https://docu-mind-dun.vercel.app",
                "link_text": "Launch Live Demo",
                "is_external": True,
                "badge_color": "amber"
            },
            {
                "tag": "Featured Live App",
                "title": "Expenses Tracker",
                "short_desc": "Personal budget management with Next.js 14, Drizzle ORM, Clerk, and Recharts.",
                "link": "https://expenses-tracker-olive-chi.vercel.app",
                "link_text": "Launch Live Demo",
                "is_external": True,
                "badge_color": "silver"
            },
            {
                "tag": "Academic Qualifications",
                "title": "MCA • LNCT Bhopal (7.70 CGPA)",
                "short_desc": "B.Sc Computer Science (7.50 CGPA) • Rajeev Gandhi College • Python Certified.",
                "link": "#experience",
                "link_text": "View Education Details",
                "is_external": False,
                "badge_color": "amber"
            }
        ]
    },
    "projects": [
        {
            "id": "documind",
            "title": "DocuMind — AI Document Intelligence & Knowledge Assistant",
            "category": "AI / Full-Stack Enterprise Platform",
            "featured": True,
            "badge": "Featured AI System",
            "summary": (
                "An end-to-end AI document intelligence platform built with Next.js 14 App Router, React, and Node.js. "
                "Enables multi-format document ingestion (PDF, DOCX, TXT, CSV) with binary magic-byte validation, "
                "vector search indexing in PostgreSQL via pgvector, and grounded conversational "
                "assistance with verifiable page-level citations."
            ),
            "preview_image": "/assets/images/documind-preview.png",
            "live_url": "https://docu-mind-dun.vercel.app",
            "github_url": "https://github.com/shadow190202/DocuMind",
            "highlights": [
                "Architected a full-stack document intelligence platform using Next.js 14 App Router, React, and Node.js, enabling multi-format document ingestion (PDF, DOCX, TXT, CSV) with binary magic-byte validation and physical page attribution.",
                "Implemented an end-to-end vector search pipeline and indexed chunks in PostgreSQL using pgvector cosine distance search (<=>) with Drizzle ORM.",
                "Engineered a grounded conversational RAG assistant featuring token-budgeted context assembly, verifiable page-level source citations, and hallucination-resistant fallback responses.",
                "Built automated document summarization (executive summaries, bullet points, key takeaways) with database caching to eliminate redundant AI calls, alongside structured side-by-side document comparison analytics.",
                "Secured application with Clerk authentication, PostgreSQL server-side role-based access control (RBAC), multi-user document permissions (read, write, admin), IDOR protection, admin telemetry dashboard, and 570+ automated tests."
            ],
            "tags": [
                "Next.js 14 (App Router)",
                "React",
                "Node.js",
                "PostgreSQL",
                "pgvector",
                "Drizzle ORM",
                "Docker",
                "Clerk Auth",
                "Tailwind CSS",
                "Vercel"
            ],
            "architecture_specs": [
                {"label": "Architecture Type", "value": "Full-Stack Retrieval-Augmented Generation (RAG)"},
                {"label": "Vector Database", "value": "PostgreSQL with pgvector cosine distance indexing"},
                {"label": "ORM & Migrations", "value": "Drizzle ORM"},
                {"label": "Ingestion Formats", "value": "PDF, DOCX, TXT, CSV with Magic-Byte validation"},
                {"label": "Security Model", "value": "Clerk Auth + Server-side RBAC & IDOR Guard"},
                {"label": "Testing & Reliability", "value": "570+ Unit & E2E Automated Tests Passed"}
            ]
        },
        {
            "id": "expenses-tracker",
            "title": "Expenses Tracker — Personal Budgeting & Financial Analytics",
            "category": "Full-Stack Web Application / Financial Tech",
            "featured": True,
            "badge": "Full-Stack Dashboard",
            "summary": (
                "A modern, full-stack personal budgeting & expense management platform built with Next.js 14 App Router, "
                "PostgreSQL, Drizzle ORM, Clerk Auth, and Recharts. Empowers users to set category budgets, record expenses in real-time, "
                "and visualize spending trends through interactive analytics."
            ),
            "preview_image": "/assets/images/expenses-tracker-preview.svg",
            "live_url": "https://expenses-tracker-olive-chi.vercel.app",
            "github_url": "https://github.com/shadow190202/Expenses-Tracker",
            "highlights": [
                "Built an end-to-end personal finance management platform using Next.js 14 App Router, React, and Tailwind CSS with a clean, responsive dashboard layout.",
                "Designed relational database models in PostgreSQL with Drizzle ORM, orchestrating automatic schema migrations with drizzle-kit.",
                "Implemented secure user authentication and multi-tenant session isolation using Clerk Auth to ensure individual budget and transaction privacy.",
                "Integrated Recharts interactive visual analytics, generating dynamic bar charts comparing Budget Allocated vs. Total Actual Spend.",
                "Engineered complete CRUD workflows for budget caps and dynamic expense tracking with real-time UI state updates and deletion refreshes."
            ],
            "tags": [
                "Next.js 14 (App Router)",
                "React",
                "PostgreSQL",
                "Drizzle ORM",
                "drizzle-kit",
                "Clerk Auth",
                "Tailwind CSS",
                "Recharts",
                "Vercel"
            ],
            "architecture_specs": [
                {"label": "Frontend Framework", "value": "Next.js 14 App Router (React)"},
                {"label": "Authentication", "value": "Clerk Multi-Tenant User Sessions"},
                {"label": "Database", "value": "PostgreSQL (Neon / Cloud SQL)"},
                {"label": "Data Access Layer", "value": "Drizzle ORM + Schema Migrations"},
                {"label": "Analytics Visuals", "value": "Recharts Dynamic Spending Charts"},
                {"label": "Component Library", "value": "Modular Tailwind CSS Architecture"}
            ]
        },
        {
            "id": "ola-dashboard",
            "title": "Ola Ride Bookings Dashboard — Bengaluru Mobility Telemetry",
            "category": "Business Intelligence / Interactive Analytics",
            "featured": True,
            "badge": "Interactive Power BI",
            "summary": (
                "An interactive 5-page Power BI analytics report rebuilt as a live web telemetry console analyzing "
                "100,000 Bengaluru ride bookings (Oct 2026). Explores booking outcomes, 7 vehicle tiers, "
                "₹15.67M revenue flows, cancellation root causes, and driver/customer ratings."
            ),
            "preview_image": "/assets/images/ola-dashboard-preview.png",
            "live_url": "/ola-dashboard",
            "github_url": "https://github.com/shadow190202/Ola-Dashboard",
            "highlights": [
                "Modelled 100,000 Bengaluru ride-hailing records across 20 attributes (booking status, vehicle fleet, payment methods, VTAT/CTAT, fares, and ratings) from Excel via Power Query into Power BI Desktop.",
                "Structured a 5-page report architecture (Overall, Vehicle Type, Revenue, Cancellation, Ratings) unified by synchronized date slicers and left-rail navigation actions.",
                "Authored DAX measures including dynamic cancellation percentages and vehicle-tier revenue aggregations tracking ₹15.67M in total booking value across 50 Bengaluru pickup zones.",
                "Identified operational bottlenecks showing 62% ride completion, driver cancellations (18%) outpacing customer cancellations (10%), and UPI leading payments at ~45% share.",
                "Ported the complete 5-page Power BI experience directly into this portfolio as a live interactive web console with real-time date slicing, vehicle filtering, and chart scrubbing."
            ],
            "tags": [
                "Power BI Desktop",
                "DAX Measures",
                "Power Query",
                "Microsoft Excel",
                "Data Modeling",
                "Interactive Web BI",
                "FastAPI"
            ],
            "architecture_specs": [
                {"label": "Dataset Scale", "value": "100,000 Bookings x 20 Columns (Oct 2026)"},
                {"label": "Report Architecture", "value": "5 Synchronized Pages (Overall, Vehicle, Revenue, Cancel, Ratings)"},
                {"label": "Source Artifacts", "value": "ola-dashboard.pbix / .pbit + Bengaluru_Ride_Bookings.xlsx"},
                {"label": "Business Measures", "value": "DAX Cancel_percentage, Avg Fare (₹252.76), Avg Distance (10.08 km)"},
                {"label": "Geographic Coverage", "value": "50 Bengaluru Pickup Zones (Vijayanagar, Marathahalli, Silk Board)"},
                {"label": "Web Porting", "value": "Live Interactive Telemetry Console at /ola-dashboard"}
            ]
        }
    ],
    "skills": [
        {
            "group": "BI, Data Analytics & Excel",
            "icon": "chart",
            "skills": [
                "Microsoft Power BI (Power Query, DAX, PBIR)",
                "KPI Dashboards & MIS Reporting",
                "Microsoft Excel (Pivot Tables, XLOOKUP, Macros)",
                "Data Cleaning & Wrangling",
                "Exploratory Data Analysis (EDA)",
                "Basic Statistics & Recharts"
            ]
        },
        {
            "group": "SQL, Backend & Databases",
            "icon": "server",
            "skills": [
                "SQL & Relational Schema Design",
                "PostgreSQL (Neon Serverless & pgvector)",
                "B-Tree Indexing & Financial Precision",
                "Node.js & Drizzle ORM",
                "RESTful APIs Architecture",
                "Server-Side RBAC & Security"
            ]
        },
        {
            "group": "Python & AI Engineering",
            "icon": "brain",
            "skills": [
                "Python (Pandas, NumPy, Matplotlib)",
                "OOP & Structured File Handling",
                "Retrieval-Augmented Generation (RAG)",
                "Semantic & Cosine Search (<=>)",
                "Document Summarization & Analytics",
                "Full-Stack AI Architecture"
            ]
        },
        {
            "group": "Frontend, Tools & Core CS",
            "icon": "layout",
            "skills": [
                "Next.js (App Router) & React.js",
                "Tailwind CSS & JavaScript (ES6+)",
                "HTML5, CSS3 & Responsive Design",
                "Docker, Git & GitHub",
                "Clerk Auth & Vercel Deployment",
                "OOP, DBMS, OS & Networks"
            ]
        }
    ],
    "experience": [
        {
            "role": "Data Analytics Intern",
            "company": "3Skill Training (3Skill Edtech Pvt. Ltd.)",
            "location": "Remote",
            "duration": "Jul 2026 — Sep 2026",
            "type": "2 Months Internship",
            "bullets": [
                "Completed a 2-month remote, project-based Data Analytics internship focused on applied analytical workflows (completed 05 Sep 2026; Certificate ID: ID-INTERN262688).",
                "Performed data cleaning, exploratory data analysis, and dashboard visualization tasks using SQL, Power BI, Microsoft Excel, and Python."
            ],
            "tags": ["SQL", "Power BI", "Microsoft Excel", "Python", "Data Cleaning"]
        },
        {
            "role": "Python Development Trainee",
            "company": "Ypsilon IT Solutions Pvt. Ltd.",
            "location": "Bhopal, India",
            "duration": "May 2025",
            "type": "7-Day College Workshop",
            "bullets": [
                "Completed hands-on Python training covering object-oriented programming (OOP), control structures, and modular script architecture.",
                "Built Python utility scripts for structured data handling and file manipulation, and solved algorithmic problem sets under mentor guidance."
            ],
            "tags": ["Python", "OOP", "Structured Data Handling", "File Manipulation"]
        }
    ],
    "education": [
        {
            "degree": "Master of Computer Applications (MCA)",
            "institution": "Lakshmi Narain College of Technology, Bhopal",
            "duration": "2024 — Jul 2026",
            "score": "CGPA: 7.70",
            "highlights": "Completed July 2026. Focused on Advanced Web Engineering, Distributed Systems, Database Management, and Artificial Intelligence."
        },
        {
            "degree": "Bachelor of Science (Computer Science)",
            "institution": "Rajeev Gandhi College, Bhopal",
            "duration": "2021 — 2024",
            "score": "CGPA: 7.50",
            "highlights": "Strong grounding in Computer Science fundamentals, Object-Oriented Programming, Data Structures, and Software Development."
        }
    ],
    "certifications": [
        {
            "title": "2-Month Internship in Data Analytics",
            "issuer": "3Skill Training (3Skill Edtech Pvt. Ltd.) · 05 Sep 2026",
            "description": "Certificate ID: ID-INTERN262688 — Applied data cleaning, exploratory analysis, and BI dashboard visualization across SQL, Power BI, Excel, and Python."
        },
        {
            "title": "7-Day Hands-On Python Development Workshop",
            "issuer": "Ypsilon IT Solutions Pvt. Ltd. · May 2025",
            "description": "Certified completion of hands-on Python programming, OOP, structured data handling, and file manipulation."
        }
    ]
}
