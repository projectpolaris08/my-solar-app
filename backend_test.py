#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class SolarEnergyAPITester:
    def __init__(self, base_url="https://panel-pulse-2.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_client_id = None

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            print(f"❌ {test_name} - FAILED: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            details = ""
            
            if not success:
                details = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'No error details')}"
                except:
                    details += f" - Response: {response.text[:200]}"
            
            self.log_result(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            else:
                return None

        except Exception as e:
            self.log_result(name, False, f"Exception: {str(e)}")
            return None

    def test_user_registration(self):
        """Test user registration"""
        test_user_data = {
            "email": f"test_admin_{datetime.now().strftime('%H%M%S')}@sunterra.com",
            "password": "TestPass123!",
            "name": "Test Admin User",
            "role": "admin"
        }
        
        response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if response and 'token' in response:
            self.token = response['token']
            self.test_email = test_user_data['email']
            return True
        return False

    def test_user_login(self):
        """Test user login with registered credentials"""
        if not hasattr(self, 'test_email'):
            self.log_result("User Login", False, "No registered user to test login")
            return False
            
        login_data = {
            "email": self.test_email,
            "password": "TestPass123!"
        }
        
        response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if response and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return response is not None

    def test_create_client(self):
        """Test creating a new client"""
        client_data = {
            "name": "Test Solar Client",
            "email": "client@testsolar.com",
            "location": "San Francisco, CA",
            "phone": "+1-555-0123",
            "installation_date": "2024-01-15",
            "system_capacity": 25.5,
            "panel_count": 48
        }
        
        response = self.run_test(
            "Create Client",
            "POST",
            "clients",
            200,
            data=client_data
        )
        
        if response and 'id' in response:
            self.created_client_id = response['id']
            return True
        return False

    def test_get_clients(self):
        """Test getting all clients"""
        response = self.run_test(
            "Get All Clients",
            "GET",
            "clients",
            200
        )
        return response is not None and isinstance(response, list)

    def test_get_client_by_id(self):
        """Test getting a specific client by ID"""
        if not self.created_client_id:
            self.log_result("Get Client by ID", False, "No client ID available")
            return False
            
        response = self.run_test(
            "Get Client by ID",
            "GET",
            f"clients/{self.created_client_id}",
            200
        )
        return response is not None

    def test_generate_metrics(self):
        """Test generating metrics for a client"""
        if not self.created_client_id:
            self.log_result("Generate Metrics", False, "No client ID available")
            return False
            
        response = self.run_test(
            "Generate Metrics",
            "POST",
            f"metrics/generate/{self.created_client_id}",
            200
        )
        return response is not None

    def test_get_client_metrics(self):
        """Test getting metrics for a client"""
        if not self.created_client_id:
            self.log_result("Get Client Metrics", False, "No client ID available")
            return False
            
        response = self.run_test(
            "Get Client Metrics",
            "GET",
            f"metrics/{self.created_client_id}",
            200
        )
        return response is not None and isinstance(response, list)

    def test_get_latest_metrics(self):
        """Test getting latest metrics for a client"""
        if not self.created_client_id:
            self.log_result("Get Latest Metrics", False, "No client ID available")
            return False
            
        response = self.run_test(
            "Get Latest Metrics",
            "GET",
            f"metrics/{self.created_client_id}/latest",
            200
        )
        return response is not None

    def test_get_alerts(self):
        """Test getting all alerts"""
        response = self.run_test(
            "Get All Alerts",
            "GET",
            "alerts",
            200
        )
        return response is not None and isinstance(response, list)

    def test_get_client_alerts(self):
        """Test getting alerts for a specific client"""
        if not self.created_client_id:
            self.log_result("Get Client Alerts", False, "No client ID available")
            return False
            
        response = self.run_test(
            "Get Client Alerts",
            "GET",
            f"alerts/{self.created_client_id}",
            200
        )
        return response is not None and isinstance(response, list)

    def test_dashboard_stats(self):
        """Test getting dashboard statistics"""
        response = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        
        if response:
            required_fields = ['total_clients', 'active_systems', 'total_power_output', 'active_alerts']
            for field in required_fields:
                if field not in response:
                    self.log_result("Dashboard Stats Validation", False, f"Missing field: {field}")
                    return False
            return True
        return False

    def test_unauthorized_access(self):
        """Test that endpoints require authentication"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        response = self.run_test(
            "Unauthorized Access Test",
            "GET",
            "clients",
            401
        )
        
        # Restore token
        self.token = original_token
        return response is None  # Should fail with 401

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Sunterra Solar Energy API Tests")
        print("=" * 60)
        
        # Authentication tests
        print("\n📋 AUTHENTICATION TESTS")
        if not self.test_user_registration():
            print("❌ Registration failed, stopping tests")
            return False
            
        if not self.test_user_login():
            print("❌ Login failed, stopping tests")
            return False
            
        self.test_get_current_user()
        
        # Client management tests
        print("\n👥 CLIENT MANAGEMENT TESTS")
        self.test_create_client()
        self.test_get_clients()
        self.test_get_client_by_id()
        
        # Metrics tests
        print("\n📊 METRICS TESTS")
        self.test_generate_metrics()
        self.test_get_client_metrics()
        self.test_get_latest_metrics()
        
        # Alerts tests
        print("\n🚨 ALERTS TESTS")
        self.test_get_alerts()
        self.test_get_client_alerts()
        
        # Dashboard tests
        print("\n📈 DASHBOARD TESTS")
        self.test_dashboard_stats()
        
        # Security tests
        print("\n🔒 SECURITY TESTS")
        self.test_unauthorized_access()
        
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.tests_run - self.tests_passed > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   • {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = SolarEnergyAPITester()
    
    try:
        success = tester.run_all_tests()
        tester.print_summary()
        
        # Save results to file
        with open('/app/test_reports/backend_test_results.json', 'w') as f:
            json.dump({
                'timestamp': datetime.now().isoformat(),
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                'results': tester.test_results
            }, f, indent=2)
        
        return 0 if success else 1
        
    except Exception as e:
        print(f"❌ Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())