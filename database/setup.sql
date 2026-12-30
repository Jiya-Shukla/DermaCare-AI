DROP DATABASE IF EXISTS hospital_erp;
CREATE DATABASE hospital_erp;
USE hospital_erp;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'staff'
);
CREATE TABLE patients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  age INT,
  gender VARCHAR(10),
  phone VARCHAR(15),
  address VARCHAR(255),
  user_id INT NULL UNIQUE
);
CREATE TABLE doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  specialization VARCHAR(100),
  phone VARCHAR(15),
  fees DECIMAL(10,2)
);
CREATE TABLE appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  appointment_date DATE,
  appointment_time TIME,
  status VARCHAR(20) DEFAULT 'scheduled',
  reason VARCHAR(255) NULL,
  next_visit DATE NULL,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);
CREATE TABLE prescriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NOT NULL,
  medicines TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);
CREATE TABLE bills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  appointment_id INT NULL,
  doctor_fee DECIMAL(10,2),
  medicine_fee DECIMAL(10,2),
  lab_fee DECIMAL(10,2),
  total_amount DECIMAL(10,2),
  payment_status VARCHAR(10) DEFAULT 'pending',
  payment_method VARCHAR(10) NULL,
  paid_on DATE NULL,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE TABLE medicines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  company VARCHAR(100),
  price DECIMAL(10,2)
);
CREATE TABLE inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  medicine_id INT NOT NULL,
  quantity INT,
  expiry_date DATE,
  FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON DELETE CASCADE
);
CREATE TABLE lab_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  report_name VARCHAR(100),
  result VARCHAR(255),
  report_date DATE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE TABLE diagnosis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  doctor_id INT NULL,
  disease VARCHAR(100) NOT NULL,
  body_area VARCHAR(100) NULL,
  severity ENUM('mild','moderate','severe') DEFAULT 'mild',
  notes TEXT NULL,
  diagnosed_on DATE NOT NULL,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE TABLE skin_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id INT NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  note VARCHAR(255) NULL,
  taken_on DATE NOT NULL,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- DEMO DATA  (logins: staff1 / staff123  and  rahul / patient123)
INSERT INTO users (username, password, role) VALUES
('staff1', '$2b$10$v3h4XUkqtffvDXog/4xJfulgpXTnE1NtaszZi334wlT13xZxuNPDi', 'staff'),
('rahul',  '$2b$10$80xE/xq9wYeJVd8ftgqypO9NdRXczVmYju32no8s9/IYcROeoQOc.', 'patient');

INSERT INTO doctors (name, specialization, phone, fees) VALUES
('Dr. Amit', 'Dermatologist', '9876500001', 500);

INSERT INTO patients (name, age, gender, phone, address, user_id) VALUES
('Rahul Sharma', 30, 'Male',   '9876543210', 'Dehradun', 2),
('Priya Singh',  24, 'Female', '9876543211', 'Dehradun', NULL),
('Amit Verma',   35, 'Male',   '9876543212', 'Haridwar', NULL),
('Neha Gupta',   28, 'Female', '9876543213', 'Rishikesh', NULL),
('Karan Mehta',  19, 'Male',   '9876543214', 'Dehradun', NULL),
('Sneha Rawat',  42, 'Female', '9876543215', 'Mussoorie', NULL);

INSERT INTO diagnosis (patient_id, doctor_id, disease, body_area, severity, notes, diagnosed_on) VALUES
(1, 1, 'Eczema',           'Hands', 'moderate', 'Harsh soap se bachein. Din me 2 baar moisturizer lagayein.', CURDATE()),
(2, 1, 'Acne',             'Face',  'mild',     'Chehra din me 2 baar dhoyein. Tel wali cheezein kam karein.', CURDATE()),
(3, 1, 'Fungal Infection', 'Back',  'moderate', 'Kapde saaf aur sukhe rakhein.', CURDATE()),
(4, 1, 'Psoriasis',        'Elbow', 'severe',   'Regular follow-up zaroori hai.', CURDATE()),
(5, 1, 'Acne',             'Face',  'moderate', 'Dhoop me sunscreen lagayein.', CURDATE()),
(6, 1, 'Vitiligo',         'Hands', 'mild',     'Dhoop se bachav aur sunscreen.', CURDATE());

INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status, reason, next_visit) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 14 DAY), '10:30:00', 'completed', 'Skin rash',         DATE_ADD(CURDATE(), INTERVAL 7 DAY)),
(1, 1, DATE_ADD(CURDATE(), INTERVAL 7 DAY),  '11:00:00', 'scheduled', 'Follow-up checkup', NULL),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  '12:00:00', 'completed', 'Pimples',           NULL),
(3, 1, CURDATE(),                            '15:00:00', 'scheduled', 'Itching on back',   NULL);

INSERT INTO prescriptions (patient_id, doctor_id, medicines, notes) VALUES
(1, 1, 'Clobetasol cream, Cetirizine 10mg', 'Cream raat ko lagayein, 7 din tak'),
(2, 1, 'Adapalene gel, Clindamycin gel',    'Raat ko chehre par lagayein');

INSERT INTO bills (patient_id, appointment_id, doctor_fee, medicine_fee, lab_fee, total_amount, payment_status, payment_method, paid_on) VALUES
(1, 1, 500, 350, 0,   850,  'paid',    'upi', CURDATE()),
(2, 3, 500, 420, 200, 1120, 'pending', NULL,  NULL),
(3, 4, 500, 0,   0,   500,  'pending', NULL,  NULL);

INSERT INTO medicines (name, company, price) VALUES
('Clobetasol Cream', 'Cipla', 120),
('Adapalene Gel',    'Sun Pharma', 210),
('Cetirizine 10mg',  'Dr. Reddys', 30);

INSERT INTO inventory (medicine_id, quantity, expiry_date) VALUES
(1, 50, '2027-12-31'), (2, 40, '2027-10-31'), (3, 100, '2028-03-31');

INSERT INTO lab_reports (patient_id, report_name, result, report_date) VALUES
(1, 'Skin Allergy Test', 'Mild allergic reaction', CURDATE());
