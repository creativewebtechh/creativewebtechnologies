CREATE DATABASE IF NOT EXISTS creativeweb_tech CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE creativeweb_tech;

CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'admin',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email_verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_email_token_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  objectives JSON NULL,
  skills JSON NULL,
  level VARCHAR(40) NOT NULL DEFAULT 'Foundational',
  duration_label VARCHAR(60) NOT NULL DEFAULT '',
  duration_weeks INT NULL,
  price_ngn DECIMAL(12,2) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  status ENUM('pending_payment','paid','cancelled','completed') NOT NULL DEFAULT 'pending_payment',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_student_course (student_id, course_id),
  CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollment_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enrollment_id INT UNSIGNED NOT NULL,
  tx_ref VARCHAR(190) NOT NULL UNIQUE,
  amount_ngn DECIMAL(12,2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'NGN',
  status ENUM('pending','successful','failed','refunded') NOT NULL DEFAULT 'pending',
  flutterwave_id VARCHAR(80) NULL,
  flw_ref VARCHAR(190) NULL,
  checkout_link TEXT NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  project_type VARCHAR(120) NOT NULL,
  budget VARCHAR(80) NOT NULL DEFAULT '',
  timeline VARCHAR(80) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status ENUM('pending','contacted','closed') NOT NULL DEFAULT 'pending',
  admin_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  company VARCHAR(160) NOT NULL DEFAULT '',
  project_type VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  budget VARCHAR(80) NOT NULL,
  timeline VARCHAR(80) NOT NULL,
  status ENUM('pending','contacted','closed') NOT NULL DEFAULT 'pending',
  admin_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY,
  csrf_token CHAR(64) NOT NULL,
  user_type VARCHAR(20) NULL,
  user_id INT UNSIGNED NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS webhook_events (
  event_key VARCHAR(255) PRIMARY KEY,
  payload JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  to_email VARCHAR(190) NOT NULL DEFAULT '',
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  status VARCHAR(40) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id INT UNSIGNED NULL,
  action VARCHAR(120) NOT NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(120) PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NULL,
  student_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/pdf',
  file_size INT UNSIGNED NOT NULL DEFAULT 0,
  file_data MEDIUMBLOB NOT NULL,
  created_by INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_course_notes_course (course_id),
  INDEX idx_course_notes_student (student_id),
  CONSTRAINT fk_course_notes_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_course_notes_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS student_submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NULL,
  original_name VARCHAR(255) NULL,
  mime_type VARCHAR(120) NULL,
  file_size INT UNSIGNED NOT NULL DEFAULT 0,
  file_data MEDIUMBLOB NULL,
  status ENUM('submitted','reviewed') NOT NULL DEFAULT 'submitted',
  admin_remark TEXT NULL,
  reviewed_by INT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_student_submissions_student (student_id),
  INDEX idx_student_submissions_course (course_id),
  CONSTRAINT fk_student_submissions_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_student_submissions_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO courses (slug, title, description, objectives, skills, level, duration_label, price_ngn, active, sort_order) VALUES
('html-and-css', 'HTML and CSS', 'Build structured, responsive web pages with modern semantic HTML and CSS layout techniques.', '["Create semantic page structures","Style responsive layouts","Understand accessibility basics"]', '["HTML","CSS","Responsive Design"]', 'Beginner', '4 weeks', NULL, 1, 1),
('javascript', 'JavaScript', 'Learn the language of the web through practical exercises and small interactive projects.', '["Understand core language concepts","Work with the DOM","Write reusable functions"]', '["JavaScript","DOM","Problem Solving"]', 'Beginner', '6 weeks', NULL, 1, 2),
('react', 'React', 'Develop component-based interfaces and manage application state with modern React patterns.', '["Build reusable components","Manage state and props","Connect to APIs"]', '["React","Components","Frontend"]', 'Intermediate', '6 weeks', NULL, 1, 3),
('frontend-development', 'Frontend Development', 'Bring together HTML, CSS, JavaScript and React to build complete user-facing applications.', '["Plan interface structure","Implement responsive components","Consume application data"]', '["HTML","CSS","JavaScript","React"]', 'Intermediate', '8 weeks', NULL, 1, 4),
('backend-development', 'Backend Development', 'Design server-side logic, data models and APIs that power reliable digital products.', '["Build REST APIs","Model application data","Handle authentication fundamentals"]', '["Node.js","APIs","Databases"]', 'Intermediate', '8 weeks', NULL, 1, 5),
('full-stack-development', 'Full-Stack Development', 'Connect polished frontends with practical backend services in an end-to-end development workflow.', '["Plan a full application","Build frontend and backend features","Deploy a complete project"]', '["React","Node.js","Databases"]', 'Intermediate', '12 weeks', NULL, 1, 6),
('python', 'Python', 'Develop programming confidence through readable syntax, practical scripts and project work.', '["Use Python fundamentals","Work with data structures","Build small utilities"]', '["Python","Automation","Problem Solving"]', 'Beginner', '6 weeks', NULL, 1, 7),
('node-js', 'Node.js', 'Build JavaScript services and APIs that run outside the browser.', '["Create Node.js services","Design REST endpoints","Connect applications to data stores"]', '["Node.js","REST APIs","JavaScript"]', 'Intermediate', '6 weeks', NULL, 1, 8),
('cloud-computing', 'Cloud Computing', 'Understand cloud services, deployment models and the practical decisions behind cloud architecture.', '["Explain core cloud concepts","Deploy an application","Configure environments and access"]', '["Cloud","Deployment","Architecture"]', 'Foundational', '6 weeks', NULL, 1, 9),
('devops-engineering', 'DevOps Engineering', 'Learn the practices and tooling that make software delivery repeatable, observable and automated.', '["Build delivery pipelines","Automate deployments","Use monitoring and logging"]', '["CI/CD","Linux","Automation"]', 'Intermediate', '10 weeks', NULL, 1, 10),
('docker', 'Docker', 'Package applications into consistent containers and manage local development environments.', '["Write Dockerfiles","Use container images","Run multi-service setups"]', '["Docker","Containers","Linux"]', 'Foundational', '4 weeks', NULL, 1, 11),
('kubernetes', 'Kubernetes', 'Explore container orchestration through deployments, services and practical cluster concepts.', '["Understand Kubernetes objects","Deploy containerised applications","Inspect workloads and logs"]', '["Kubernetes","Containers","Operations"]', 'Intermediate', '8 weeks', NULL, 1, 12),
('linux-administration', 'Linux Administration', 'Gain confidence managing Linux systems, users, services and server environments.', '["Navigate the Linux shell","Manage users and permissions","Administer services and processes"]', '["Linux","Shell","System Administration"]', 'Foundational', '6 weeks', NULL, 1, 13)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), objectives = VALUES(objectives), skills = VALUES(skills), level = VALUES(level), duration_label = VALUES(duration_label), active = VALUES(active), sort_order = VALUES(sort_order);
