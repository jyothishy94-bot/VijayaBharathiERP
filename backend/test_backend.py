import unittest
import json
import os
import shutil
from app import app, SEATS_FILE, DOCX_FILE, ERP_USERS_TMP_FILE, ERP_STUDENTS_TMP_FILE

class TestBackend(unittest.TestCase):
    def setUp(self):
        # Set up test client
        self.app = app.test_client()
        self.app.testing = True
        
        # Backup seats.json if it exists
        self.seats_backup = None
        if os.path.exists(SEATS_FILE):
            with open(SEATS_FILE, "r") as f:
                self.seats_backup = f.read()

        # Backup erp tmp files if they exist
        self.erp_users_backup = None
        if os.path.exists(ERP_USERS_TMP_FILE):
            with open(ERP_USERS_TMP_FILE, "r") as f:
                self.erp_users_backup = f.read()
            os.remove(ERP_USERS_TMP_FILE)

        self.erp_students_backup = None
        if os.path.exists(ERP_STUDENTS_TMP_FILE):
            with open(ERP_STUDENTS_TMP_FILE, "r") as f:
                self.erp_students_backup = f.read()
            os.remove(ERP_STUDENTS_TMP_FILE)

        # Backup Admissions_2026.docx if it exists
        self.docx_backup = False

        if os.path.exists(DOCX_FILE):
            self.docx_backup = True
            os.rename(DOCX_FILE, DOCX_FILE + ".bak")

        # Initialize clean seats.json for tests
        initial_seats = {
            "Nursery": 30, "LKG": 30, "UKG": 30,
            "Class 1": 30, "Class 2": 30, "Class 3": 30,
            "Class 4": 30, "Class 5": 30, "Class 6": 30,
            "Class 7": 30, "Class 8": 30, "Class 9": 30,
            "Class 10": 30
        }
        with open(SEATS_FILE, "w") as f:
            json.dump(initial_seats, f)

    def tearDown(self):
        # Restore backups
        if self.seats_backup:
            with open(SEATS_FILE, "w") as f:
                f.write(self.seats_backup)
        elif os.path.exists(SEATS_FILE):
            os.remove(SEATS_FILE)

        if self.erp_users_backup is not None:
            with open(ERP_USERS_TMP_FILE, "w") as f:
                f.write(self.erp_users_backup)
        elif os.path.exists(ERP_USERS_TMP_FILE):
            os.remove(ERP_USERS_TMP_FILE)

        if self.erp_students_backup is not None:
            with open(ERP_STUDENTS_TMP_FILE, "w") as f:
                f.write(self.erp_students_backup)
        elif os.path.exists(ERP_STUDENTS_TMP_FILE):
            os.remove(ERP_STUDENTS_TMP_FILE)

        if os.path.exists(DOCX_FILE):
            os.remove(DOCX_FILE)
            
        if self.docx_backup:
            os.rename(DOCX_FILE + ".bak", DOCX_FILE)

    def test_get_seats(self):
        response = self.app.get("/api/seats")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data["Nursery"], 30)
        self.assertEqual(data["Class 10"], 30)

    def test_submit_admission_validation(self):
        # Missing required field
        payload = {
            "studentName": "John Doe",
            "parentName": "Jane Doe",
            "parentPhone": "" # Empty phone
        }
        response = self.app.post("/api/submit-admission", 
                                 data=json.dumps(payload),
                                 content_type="application/json")
        self.assertEqual(response.status_code, 400)

    def test_submit_admission_success(self):
        payload = {
            "studentName": "John Doe",
            "parentName": "Jane Doe",
            "parentPhone": "9876543210",
            "className": "Class 5",
            "email": "john.doe@example.com",
            "address": "123 Main St, Madanapalle"
        }
        response = self.app.post("/api/submit-admission", 
                                 data=json.dumps(payload),
                                 content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertEqual(data["seats"]["Class 5"], 29) # Decremented by 1
        
        # Verify DOCX file was created
        self.assertTrue(os.path.exists(DOCX_FILE))

    def test_update_seats_unauthorized(self):
        payload = {
            "className": "Class 5",
            "seats": 15
        }
        # Testing with no password
        response = self.app.post("/api/admin/update-seats", 
                                 data=json.dumps(payload),
                                 content_type="application/json")
        self.assertEqual(response.status_code, 401)

    def test_update_seats_authorized(self):
        payload = {
            "className": "Class 8",
            "seats": 25
        }
        # Testing with headers password check
        response = self.app.post("/api/admin/update-seats", 
                                 data=json.dumps(payload),
                                 headers={"X-Admin-Password": "Admin@VBHS2026"},
                                 content_type="application/json")
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertEqual(data["seats"]["Class 8"], 25)

    def test_erp_real_staff_directory_bulk_csv_and_parent_login(self):
        import app as app_module
        orig_pw = app_module.ADMIN_PASSWORD
        orig_seeded = app_module._erp_seeded_done
        app_module.ADMIN_PASSWORD = "Admin@VBHS2026"
        app_module._erp_seeded_done = False
        try:
            # 1. Principal login via ADMIN_PASSWORD
            staff_res = self.app.post(
                "/api/erp/login",
                data=json.dumps({
                    "loginType": "staff",
                    "username": "principal",
                    "password": "Admin@VBHS2026",
                }),
                content_type="application/json",
            )
            self.assertEqual(staff_res.status_code, 200)
            staff_token = json.loads(staff_res.data)["token"]

            # 2. Directory starts empty (0 dummy students) & only principal in staff list
            empty_res = self.app.get("/api/erp/students", headers={"X-ERP-Token": staff_token})
            self.assertEqual(empty_res.status_code, 200)
            self.assertEqual(len(json.loads(empty_res.data)["students"]), 0)

            list_staff = self.app.get("/api/erp/staff", headers={"X-ERP-Token": staff_token})
            self.assertEqual(list_staff.status_code, 200)
            staff_items = json.loads(list_staff.data)["staff"]
            self.assertEqual(len(staff_items), 1)
            self.assertEqual(staff_items[0]["username"], "principal")

            # 3. Principal creates, updates, authenticates, and deletes a real teacher account
            create_t = self.app.post(
                "/api/erp/staff",
                data=json.dumps({
                    "username": "lakshmi_9d",
                    "password": "RealPass@9D",
                    "name": "S. Lakshmi Devi",
                    "role": "teacher",
                    "assignedGrade": "Class 9",
                    "assignedSection": "D",
                }),
                headers={"X-ERP-Token": staff_token},
                content_type="application/json",
            )
            self.assertEqual(create_t.status_code, 201)

            t_login = self.app.post(
                "/api/erp/login",
                data=json.dumps({
                    "loginType": "staff",
                    "username": "lakshmi_9d",
                    "password": "RealPass@9D",
                }),
                content_type="application/json",
            )
            self.assertEqual(t_login.status_code, 200)
            self.assertEqual(json.loads(t_login.data)["user"]["assignedSection"], "D")

            del_prin = self.app.delete("/api/erp/staff/principal", headers={"X-ERP-Token": staff_token})
            self.assertEqual(del_prin.status_code, 400)

            # 4. Bulk CSV import creates real student
            bulk_res = self.app.post(
                "/api/erp/students/bulk",
                data=json.dumps({
                    "students": [
                        {
                            "admissionNo": "VBHS-9001",
                            "studentName": "Aarav Sharma",
                            "birthDate": "2014-06-15",
                            "grade": "6",
                            "section": "b",
                            "stream": "IIT_FOUNDATION",
                            "guardianName": "Rajesh Sharma",
                            "phone": "9876543210",
                        }
                    ]
                }),
                headers={"X-ERP-Token": staff_token},
                content_type="application/json",
            )
            self.assertEqual(bulk_res.status_code, 200)
            self.assertEqual(json.loads(bulk_res.data)["imported"], 1)

            # 5. Parent login rejects wrong DOB and succeeds with matching Admission No + DOB
            bad_parent = self.app.post(
                "/api/erp/login",
                data=json.dumps({
                    "loginType": "parent",
                    "admissionNo": "VBHS-9001",
                    "birthDate": "2014-01-01",
                }),
                content_type="application/json",
            )
            self.assertEqual(bad_parent.status_code, 401)

            ok_parent = self.app.post(
                "/api/erp/login",
                data=json.dumps({
                    "loginType": "parent",
                    "admissionNo": "vbhs-9001",
                    "birthDate": "15/06/2014",
                }),
                content_type="application/json",
            )
            self.assertEqual(ok_parent.status_code, 200)
            parent_data = json.loads(ok_parent.data)
            self.assertEqual(parent_data["user"]["role"], "parent")
        finally:
            app_module.ADMIN_PASSWORD = orig_pw
            app_module._erp_seeded_done = orig_seeded

if __name__ == "__main__":
    unittest.main()
