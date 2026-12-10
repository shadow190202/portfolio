"""Automated tests for Shreyansh Sahu Developer Portfolio."""
import sys
from pathlib import Path
import unittest

# Ensure project root is in sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from fastapi.testclient import TestClient
from app.main import app


class TestPortfolioApp(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        """Verify the health check endpoint returns 200 and healthy status."""
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertIn("timestamp", data)

    def test_home_page_renders_compact_projects_and_links(self):
        """Verify home page renders HTML with compact project cards and link to /projects."""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response.headers["content-type"])
        html = response.text
        self.assertIn("Shreyansh Sahu", html)
        self.assertIn("DocuMind", html)
        self.assertIn("Expenses Tracker", html)
        self.assertIn("/projects", html)
        self.assertIn("View All in Full Detail", html)

    def test_detailed_projects_page_renders(self):
        """Verify /projects and /project routes render full case studies and architectures."""
        for route in ("/projects", "/project"):
            response = self.client.get(route)
            self.assertEqual(response.status_code, 200)
            self.assertIn("text/html", response.headers["content-type"])
            html = response.text
            self.assertIn("Engineering Projects", html)
            self.assertIn("Deep Dive", html)
            self.assertIn("DocuMind", html)
            self.assertIn("Expenses Tracker", html)
            self.assertIn("Comprehensive Implementation Highlights", html)
            self.assertIn("System Specifications &amp; Architectural Matrix", html)
            self.assertIn("documind-preview.png", html)
            self.assertIn("expenses-tracker-preview.svg", html)
            self.assertIn("ola-dashboard-preview.png", html)
            self.assertIn("Ola Ride Bookings Dashboard", html)

    def test_css_references_hero_background_theme(self):
        """Verify style.css embeds hero-background-img.jpg as theme background."""
        response = self.client.get("/static/css/style.css")
        self.assertEqual(response.status_code, 200)
        self.assertIn("hero-background-img.jpg", response.text)

    def test_projects_api_endpoint(self):
        """Verify /api/projects returns DocuMind, Expenses Tracker, and Ola Dashboard projects."""
        response = self.client.get("/api/projects")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["count"], 3)

        # DocuMind checks
        self.assertEqual(data["projects"][0]["id"], "documind")
        self.assertEqual(data["projects"][0]["github_url"], "https://github.com/shadow190202/DocuMind")
        self.assertEqual(data["projects"][0]["live_url"], "https://docu-mind-dun.vercel.app")

        # Expenses-Tracker checks
        self.assertEqual(data["projects"][1]["id"], "expenses-tracker")
        self.assertEqual(data["projects"][1]["github_url"], "https://github.com/shadow190202/Expenses-Tracker")
        self.assertEqual(data["projects"][1]["live_url"], "https://expenses-tracker-olive-chi.vercel.app")
        self.assertIn("Next.js 14 (App Router)", data["projects"][1]["tags"])
        self.assertIn("Recharts", data["projects"][1]["tags"])

        # Ola-Dashboard checks
        self.assertEqual(data["projects"][2]["id"], "ola-dashboard")
        self.assertEqual(data["projects"][2]["github_url"], "https://github.com/shadow190202/Ola-Dashboard")
        self.assertEqual(data["projects"][2]["live_url"], "/ola-dashboard")
        self.assertIn("Power BI Desktop", data["projects"][2]["tags"])

    def test_contact_submission_success(self):
        """Verify contact form submission handles valid input."""
        payload = {
            "name": "Engineering Lead",
            "email": "lead@company.com",
            "subject": "Full-Stack Web Developer Opportunity",
            "message": "We reviewed your DocuMind and Expenses Tracker detailed case studies."
        }
        response = self.client.post("/api/contact", data=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertIn("Thank you, Engineering Lead", data["message"])

    def test_contact_submission_invalid_email(self):
        """Verify contact form rejects invalid email addresses."""
        payload = {
            "name": "Test User",
            "email": "invalid-email-address",
            "subject": "Inquiry",
            "message": "Testing validation"
        }
        response = self.client.post("/api/contact", data=payload)
        self.assertEqual(response.status_code, 400)
        data = response.json()
        self.assertFalse(data["success"])

    def test_asset_serving(self):
        """Verify static asset endpoints correctly serve images and SVG mockups."""
        bg_response = self.client.get("/assets/images/hero-background-img.jpg")
        self.assertEqual(bg_response.status_code, 200)
        self.assertEqual(bg_response.headers["content-type"], "image/jpeg")

        avatar_response = self.client.get("/assets/images/my-image-hero-section.png")
        self.assertEqual(avatar_response.status_code, 200)
        self.assertEqual(avatar_response.headers["content-type"], "image/png")

        documind_response = self.client.get("/assets/images/documind-preview.png")
        self.assertEqual(documind_response.status_code, 200)
        self.assertEqual(documind_response.headers["content-type"], "image/png")

        expenses_response = self.client.get("/assets/images/expenses-tracker-preview.svg")
        self.assertEqual(expenses_response.status_code, 200)
        self.assertIn("image/svg", expenses_response.headers["content-type"])

        ola_response = self.client.get("/assets/images/ola-dashboard-preview.png")
        self.assertEqual(ola_response.status_code, 200)
        self.assertEqual(ola_response.headers["content-type"], "image/png")

    def test_user_theme_and_content_customizations(self):
        """Verify the user's custom requirements:
        1. 'Powered by' badge replaced with Shreyansh Sahu.
        2. 'Quality Assurance' badge removed.
        3. 3 hero boxes contain DocuMind, Expenses Tracker, and Education details in short.
        4. Vector Embeddings (768-dim) and Google Gemini API (2.5 Flash) removed from skills.
        5. Titanium platinum theme and reveal-on-scroll animations applied.
        """
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.text

        # 1. Badge replaced to Shreyansh Sahu
        self.assertIn("Full-Stack Engineer", html)
        self.assertIn("Shreyansh Sahu", html)

        # 2. Quality Assurance removed
        self.assertNotIn("Quality Assurance", html)

        # 3. 3 hero boxes
        self.assertIn("Featured Live App", html)
        self.assertIn("DocuMind", html)
        self.assertIn("Expenses Tracker", html)
        self.assertIn("Academic Qualifications", html)
        self.assertIn("MCA • LNCT Bhopal", html)

        # 4. Removed skills
        self.assertNotIn("Vector Embeddings (768-dim)", html)
        self.assertNotIn("Google Gemini API (2.5 Flash)", html)

        # 5. Scroll reveal and Titanium theme classes
        self.assertIn("reveal-on-scroll", html)
        self.assertIn("gradient-text-titanium", html)

        # 6. CV Skills & Experience
        self.assertIn("Data Analytics Intern", html)
        self.assertIn("3Skill Training (3Skill Edtech Pvt. Ltd.)", html)
        self.assertIn("ID-INTERN262688", html)
        self.assertIn("Python Development Trainee", html)
        self.assertIn("Microsoft Power BI (Power Query, DAX, PBIR)", html)
        self.assertIn("Python (Pandas, NumPy, Matplotlib)", html)
        self.assertIn("Microsoft Excel (Pivot Tables, XLOOKUP, Macros)", html)

    def test_preloader_curtain_and_contact_button_visibility(self):
        """Verify preloader curtain is integrated and Contact Me button has proper contrast."""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.text

        # Preloader curtain elements
        self.assertIn("preloader-curtain", html)
        self.assertIn("preloader-word", html)
        self.assertIn("Welcome", html)
        self.assertIn("Shreyansh Sahu", html)
        self.assertIn("Portfolio", html)

        # Contact Me button contrast check (btn-primary shouldn't be overridden with text-white)
        self.assertIn("Contact Me", html)
        self.assertIn("btn-primary", html)
        # Verify nav contact button does not have text-white
        self.assertIn('class="btn-primary px-5 py-2 rounded-xl text-sm font-semibold"', html)

        # CSS checks
        css_response = self.client.get("/static/css/style.css")
        self.assertEqual(css_response.status_code, 200)
        self.assertIn("#preloader-curtain", css_response.text)
        self.assertIn("curtain-lift", css_response.text)
        self.assertIn(".btn-primary", css_response.text)

    def test_vercel_serverless_entrypoint_and_config(self):
        """Verify Vercel serverless entrypoint in api/index.py and vercel.json configuration."""
        import json
        from api.index import app as vercel_app
        vercel_client = TestClient(vercel_app)

        health_resp = vercel_client.get("/api/health")
        self.assertEqual(health_resp.status_code, 200)
        self.assertEqual(health_resp.json()["status"], "healthy")

        home_resp = vercel_client.get("/")
        self.assertEqual(home_resp.status_code, 200)
        self.assertIn("Shreyansh Sahu", home_resp.text)

        vercel_json_path = BASE_DIR / "vercel.json"
        self.assertTrue(vercel_json_path.exists())
        with open(vercel_json_path, "r", encoding="utf-8") as f:
            vercel_config = json.load(f)
        self.assertEqual(vercel_config["version"], 2)
        self.assertEqual(vercel_config["builds"][0]["src"], "api/index.py")
        self.assertEqual(vercel_config["builds"][0]["use"], "@vercel/python")

    def test_ola_dashboard_interactive_route_and_api(self):
        """Verify /ola-dashboard, embedded console on /projects (not home), and /api/ola-analytics."""
        # 1. Home page stays compact and does NOT embed the full interactive console
        home_resp = self.client.get("/")
        self.assertEqual(home_resp.status_code, 200)
        self.assertNotIn("data-ola-console", home_resp.text)
        self.assertNotIn("ola-cube-data", home_resp.text)

        # 2. Detailed /projects page embeds the interactive Ola console
        projects_resp = self.client.get("/projects")
        self.assertEqual(projects_resp.status_code, 200)
        self.assertIn("data-ola-console", projects_resp.text)
        self.assertIn("ola-cube-data", projects_resp.text)

        # 3. Dedicated /ola-dashboard page renders all 5 report tabs without preloader
        dash_resp = self.client.get("/ola-dashboard")
        self.assertEqual(dash_resp.status_code, 200)
        dash_html = dash_resp.text
        self.assertIn("Ola Bengaluru Ride Bookings", dash_html)
        self.assertIn('data-ola-tab="overall"', dash_html)
        self.assertIn('data-ola-tab="vehicle"', dash_html)
        self.assertIn('data-ola-tab="revenue"', dash_html)
        self.assertIn('data-ola-tab="cancellation"', dash_html)
        self.assertIn('data-ola-tab="ratings"', dash_html)
        self.assertNotIn("preloader-curtain", dash_html)

        # 3. Full analytics API returns exact 100,000-row aggregates
        api_resp = self.client.get("/api/ola-analytics")
        self.assertEqual(api_resp.status_code, 200)
        analytics = api_resp.json()["analytics"]
        self.assertEqual(analytics["kpis"]["total_bookings"], 100000)
        self.assertEqual(analytics["kpis"]["successful_bookings"], 62000)
        self.assertEqual(len(analytics["daily"]), 31)
        self.assertEqual(len(analytics["vehicles"]), 7)

        # 4. Filtered analytics API respects date range & vehicle filter
        filtered_resp = self.client.get("/api/ola-analytics?start_date=2026-10-01&end_date=2026-10-10&vehicle_type=Auto")
        self.assertEqual(filtered_resp.status_code, 200)
        filtered = filtered_resp.json()["analytics"]
        self.assertEqual(len(filtered["daily"]), 10)
        self.assertEqual(filtered["filters"]["vehicle_type"], "Auto")
        self.assertGreater(filtered["kpis"]["total_bookings"], 0)
        self.assertLess(filtered["kpis"]["total_bookings"], 100000)

    def test_motion_radial_navigation_menu(self):
        """Verify the Motion-style radial navigation hub and 6 satellites render across pages."""
        for route in ("/", "/projects", "/ola-dashboard"):
            resp = self.client.get(route)
            self.assertEqual(resp.status_code, 200)
            html = resp.text
            self.assertIn("radial-nav-fab", html)
            self.assertIn("radial-nav-overlay", html)
            self.assertIn("data-radial-item", html)
            self.assertIn('data-angle="-150"', html)
            self.assertIn('data-angle="-90"', html)
            self.assertIn('data-angle="-30"', html)
            self.assertIn('data-angle="30"', html)
            self.assertIn('data-angle="90"', html)
            self.assertIn('data-angle="150"', html)

        css_resp = self.client.get("/static/css/style.css")
        self.assertEqual(css_resp.status_code, 200)
        self.assertIn(".radial-hub-fab", css_resp.text)
        self.assertIn(".radial-item", css_resp.text)

        js_resp = self.client.get("/static/js/main.js")
        self.assertEqual(js_resp.status_code, 200)
        self.assertIn("initRadialMenu", js_resp.text)

    def test_motion_custom_content_cursor(self):
        """Verify Motion-style custom content cursor DOM, CSS states, and data-cursor targets."""
        for route in ("/", "/projects", "/ola-dashboard"):
            resp = self.client.get(route)
            self.assertEqual(resp.status_code, 200)
            html = resp.text
            self.assertIn('id="custom-cursor"', html)
            self.assertIn('id="custom-cursor-content"', html)
            self.assertIn("data-cursor=", html)

        home_html = self.client.get("/").text
        self.assertIn('data-cursor="Explore Ola BI"', home_html)
        self.assertIn('data-cursor="View DocuMind"', home_html)
        self.assertIn('data-cursor="Shreyansh Sahu"', home_html)

        css_resp = self.client.get("/static/css/style.css")
        self.assertEqual(css_resp.status_code, 200)
        self.assertIn(".custom-cursor.is-pill", css_resp.text)
        self.assertIn("@media (hover: hover) and (pointer: fine)", css_resp.text)

        js_resp = self.client.get("/static/js/main.js")
        self.assertEqual(js_resp.status_code, 200)
        self.assertIn("initCustomCursor", js_resp.text)

    def test_motion_curtains_route_and_scoped_transitions(self):
        """Verify Motion Curtains engine, CSS hooks, and page integration."""
        for route in ("/", "/projects", "/ola-dashboard"):
            resp = self.client.get(route)
            self.assertEqual(resp.status_code, 200)
            html = resp.text
            self.assertIn("/static/js/curtains.js", html)
            self.assertIn("motion_curtain_pending", html)

        curtains_js = self.client.get("/static/js/curtains.js")
        self.assertEqual(curtains_js.status_code, 200)
        for sym in ("MotionCurtains", "staggerWipe", "shutter", "blinds", "doors", "iris", "clipWipe"):
            self.assertIn(sym, curtains_js.text)

        css_resp = self.client.get("/static/css/style.css")
        self.assertEqual(css_resp.status_code, 200)
        self.assertIn(".motion-curtains", css_resp.text)
        self.assertIn(".motion-curtain", css_resp.text)
        self.assertIn("motion-curtain-arriving", css_resp.text)

        main_js = self.client.get("/static/js/main.js")
        self.assertEqual(main_js.status_code, 200)
        self.assertIn("initCurtainTransitions", main_js.text)


if __name__ == "__main__":
    unittest.main()
