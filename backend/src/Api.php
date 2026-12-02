<?php

declare(strict_types=1);

namespace Creativeweb\Backend;

final class Api
{
    private Database $db;
    private Auth $auth;
    private Mailer $mailer;
    private PaymentService $payments;
    private EmailVerification $verification;

    public function __construct(Database $db, Auth $auth, Mailer $mailer, PaymentService $payments, EmailVerification $verification)
    {
        $this->db = $db;
        $this->auth = $auth;
        $this->mailer = $mailer;
        $this->payments = $payments;
        $this->verification = $verification;

        Settings::apply(Settings::load($db));
    }

    public function handle(): never
    {
        $path = Http::path();
        $method = Http::method();

        if ($path === '/health' && $method === 'GET') {
            Http::json(['status' => 'ok', 'database' => $this->db->isAvailable()]);
        }

        if ($path === '/session' && $method === 'GET') {
            $session = $this->auth->ensureSession();
            Http::json([
                'csrf_token' => $session['csrf_token'],
                'user' => $this->auth->userSummary($session),
            ]);
        }

        if ($path === '/auth/login' && $method === 'POST') {
            $this->login();
        }

        if ($path === '/auth/logout' && $method === 'POST') {
            $this->auth->verifyCsrf();
            $this->auth->logout();
            Http::json(['message' => 'Logged out.']);
        }

        if ($path === '/contact' && $method === 'POST') {
            $this->contact();
        }

        if ($path === '/quotes' && $method === 'POST') {
            $this->quote();
        }

        if ($path === '/academy/register' && $method === 'POST') {
            $this->registerStudent();
        }

        if ($path === '/email/verify' && $method === 'POST') {
            $this->verifyEmail();
        }

        if ($path === '/email/resend' && $method === 'POST') {
            $this->resendVerification();
        }

        if ($path === '/courses' && $method === 'GET') {
            $rows = $this->db->all('SELECT * FROM courses WHERE active = 1 ORDER BY sort_order, id');
            Http::json(['courses' => array_map([$this, 'publicCourse'], $rows)]);
        }

        if (preg_match('#^/courses/([a-z0-9-]+)$#', $path, $matches) === 1 && $method === 'GET') {
            $row = $this->db->one('SELECT * FROM courses WHERE slug = ? AND active = 1 LIMIT 1', [$matches[1]]);
            if ($row === null) {
                Http::fail('Course not found.', 404);
            }
            Http::json(['course' => $this->publicCourse($row)]);
        }

        if ($path === '/me' && $method === 'GET') {
            Http::json(['user' => $this->auth->requireUser('student')]);
        }

        if ($path === '/me/enrollments' && $method === 'GET') {
            $this->studentEnrollments();
        }

        if ($path === '/me/notes' && $method === 'GET') {
            $this->studentNotes();
        }

        if ($path === '/me/submissions' && $method === 'GET') {
            $this->studentSubmissions();
        }

        if ($path === '/me/submissions' && $method === 'POST') {
            $this->createSubmission();
        }

        if (preg_match('#^/notes/(\d+)/download$#', $path, $matches) === 1 && $method === 'GET') {
            $this->downloadNote((int) $matches[1]);
        }

        if (preg_match('#^/submissions/(\d+)/download$#', $path, $matches) === 1 && $method === 'GET') {
            $this->downloadSubmission((int) $matches[1]);
        }

        if ($path === '/enrollments' && $method === 'POST') {
            $this->createEnrollment();
        }

        if ($path === '/payments/initialize' && $method === 'POST') {
            $this->initializePayment();
        }

        if ($path === '/payments/callback' && $method === 'GET') {
            $this->paymentCallback();
        }

        if ($path === '/payments/webhook' && $method === 'POST') {
            $this->paymentWebhook();
        }

        if (preg_match('#^/payments/verify/([a-z0-9-]+)$#', $path, $matches) === 1 && $method === 'POST') {
            $this->verifyPaymentByReference($matches[1]);
        }

        if ($path === '/admin/overview' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json($this->adminOverview());
        }

        if ($path === '/admin/requests' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json($this->adminRequests());
        }

        if (preg_match('#^/admin/requests/(contact|quote)/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->updateRequest($matches[1], (int) $matches[2]);
        }

        if ($path === '/admin/students' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['students' => $this->adminStudents()]);
        }

        if (preg_match('#^/admin/students/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->updateStudent((int) $matches[1]);
        }

        if ($path === '/admin/courses' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['courses' => $this->adminCourses()]);
        }

        if ($path === '/admin/courses' && $method === 'POST') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->createCourse();
        }

        if (preg_match('#^/admin/courses/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->updateCourse((int) $matches[1]);
        }

        if ($path === '/admin/enrollments' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['enrollments' => $this->adminEnrollments()]);
        }

        if (preg_match('#^/admin/enrollments/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->updateEnrollment((int) $matches[1]);
        }

        if ($path === '/admin/payments' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['payments' => $this->adminPayments()]);
        }

        if (preg_match('#^/admin/payments/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->updatePayment((int) $matches[1]);
        }

        if ($path === '/admin/notes' && $method === 'GET') {
            $this->auth->requireAdmin();
            $this->adminNotes();
        }

        if ($path === '/admin/notes' && $method === 'POST') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->createNote();
        }

        if (preg_match('#^/admin/notes/(\d+)$#', $path, $matches) === 1 && $method === 'DELETE') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->deleteNote((int) $matches[1]);
        }

        if ($path === '/admin/submissions' && $method === 'GET') {
            $this->auth->requireAdmin();
            $this->adminSubmissions();
        }

        if (preg_match('#^/admin/submissions/(\d+)$#', $path, $matches) === 1 && $method === 'PATCH') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->updateSubmission((int) $matches[1]);
        }

        if ($path === '/admin/admins' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['admins' => $this->db->all('SELECT id, name, email, role, created_at FROM admins ORDER BY id')]);
        }

        if ($path === '/admin/admins' && $method === 'POST') {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->createAdmin();
        }

        if ($path === '/admin/settings' && $method === 'GET') {
            $this->auth->requireAdmin();
            Http::json(['settings' => Settings::snapshot()]);
        }

        if ($path === '/admin/settings' && ($method === 'PATCH' || $method === 'PUT')) {
            $this->auth->requireAdmin();
            $this->auth->verifyCsrf();
            $this->updateSettings();
        }

        Http::fail('Endpoint not found.', 404);
    }

    private function value(array $data, string ...$keys): string
    {
        foreach ($keys as $key) {
            if (array_key_exists($key, $data) && is_scalar($data[$key])) {
                return trim((string) $data[$key]);
            }
        }
        return '';
    }

    private function validate(array $data, array $rules): array
    {
        $errors = [];
        $clean = [];

        foreach ($rules as $field => $config) {
            $value = trim((string) ($data[$field] ?? ''));
            if (($config['required'] ?? false) && $value === '') {
                $errors[$field] = 'This field is required.';
                continue;
            }
            if ($value !== '' && ($config['email'] ?? false) && filter_var($value, FILTER_VALIDATE_EMAIL) === false) {
                $errors[$field] = 'Enter a valid email address.';
            }
            if (($config['min'] ?? 0) > 0 && strlen($value) < (int) $config['min'] && $value !== '') {
                $errors[$field] = 'This field is too short.';
            }
            if (($config['max'] ?? 0) > 0 && strlen($value) > (int) $config['max']) {
                $errors[$field] = 'This field is too long.';
            }
            $clean[$field] = $value;
        }

        if ($errors !== []) {
            Http::fail('Please correct the highlighted fields.', 422, $errors);
        }

        return $clean;
    }

    private function inputList(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_filter(array_map('strval', $value), static fn (string $item): bool => trim($item) !== ''));
        }
        if (!is_string($value)) {
            return [];
        }
        $decoded = json_decode($value, true);
        if (is_array($decoded)) {
            return array_values(array_filter(array_map('strval', $decoded), static fn (string $item): bool => trim($item) !== ''));
        }
        $parts = preg_split('/[\r\n,]+/', $value) ?: [];
        return array_values(array_filter(array_map('trim', $parts), static fn (string $item): bool => $item !== ''));
    }

    private function storedList(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_map('strval', $value));
        }
        if (!is_string($value) || $value === '') {
            return [];
        }
        $decoded = json_decode($value, true);
        return is_array($decoded) ? array_values(array_map('strval', $decoded)) : [];
    }

    private function uploadFile(array $data): ?array
    {
        $raw = $data['file_base64'] ?? $data['file'] ?? null;
        if (!is_string($raw) || trim($raw) === '') {
            return null;
        }

        $raw = trim($raw);
        if (preg_match('#^data:[^;]+;base64,#', $raw) === 1) {
            $comma = strpos($raw, ',');
            $raw = $comma === false ? '' : substr($raw, $comma + 1);
        }

        $maxBytes = 10 * 1024 * 1024;
        if (strlen($raw) > (int) ceil($maxBytes * 4 / 3) + 2048) {
            Http::fail('The uploaded PDF is too large. Use a file up to 10 MB.', 422, ['file' => 'Maximum file size is 10 MB.']);
        }

        $binary = base64_decode($raw, true);
        if ($binary === false || $binary === '') {
            Http::fail('The uploaded file could not be read.', 422, ['file' => 'Upload a valid PDF file.']);
        }
        if (strlen($binary) > $maxBytes) {
            Http::fail('The uploaded PDF is too large. Use a file up to 10 MB.', 422, ['file' => 'Maximum file size is 10 MB.']);
        }
        if (!str_starts_with($binary, '%PDF-')) {
            Http::fail('Only PDF files are supported.', 422, ['file' => 'Upload a PDF file.']);
        }

        $name = $this->value($data, 'file_name', 'filename');
        $name = preg_replace('/[^A-Za-z0-9._-]+/', '-', basename(str_replace('\\', '/', $name))) ?: '';
        if ($name === '' || !str_ends_with(strtolower($name), '.pdf')) {
            $name = 'note-' . date('Ymd-His') . '.pdf';
        }

        return [
            'data' => $binary,
            'name' => substr($name, 0, 255),
            'mime' => 'application/pdf',
            'size' => strlen($binary),
        ];
    }

    private function publicCourse(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'description' => (string) $row['description'],
            'objectives' => $this->storedList($row['objectives'] ?? '[]'),
            'skills' => $this->storedList($row['skills'] ?? '[]'),
            'level' => (string) ($row['level'] ?? ''),
            'duration_label' => (string) ($row['duration_label'] ?? ''),
            'price_ngn' => $row['price_ngn'] === null ? null : (float) $row['price_ngn'],
        ];
    }

    private function login(): never
    {
        $this->auth->verifyCsrf();
        $data = Http::body();
        $email = $this->value($data, 'email');
        $password = $this->value($data, 'password');

        if ($email === '' || $password === '') {
            Http::fail('Email and password are required.', 422, [
                'email' => $email === '' ? 'Email is required.' : '',
                'password' => $password === '' ? 'Password is required.' : '',
            ]);
        }

        $user = $this->db->one('SELECT id, name, email, password_hash FROM admins WHERE email = ? LIMIT 1', [$email]);
        $role = 'admin';
        if ($user === null) {
            $user = $this->db->one('SELECT id, name, email, password_hash, email_verified_at FROM students WHERE email = ? LIMIT 1', [$email]);
            $role = 'student';
        }

        if ($user === null || !password_verify($password, (string) $user['password_hash'])) {
            Http::fail('The email or password is incorrect.', 401);
        }

        $session = $this->auth->login($role, (int) $user['id']);
        Http::json([
            'message' => 'Signed in.',
            'user' => [
                'id' => (int) $user['id'],
                'name' => (string) $user['name'],
                'email' => (string) $user['email'],
                'role' => $role,
                'email_verified' => $role === 'admin' || ($user['email_verified_at'] ?? null) !== null,
            ],
            'csrf_token' => $session['csrf_token'],
        ]);
    }

    private function contact(): never
    {
        $this->auth->verifyCsrf();
        $data = Http::body();
        $input = [
            'name' => $this->value($data, 'name'),
            'email' => $this->value($data, 'email'),
            'phone' => $this->value($data, 'phone'),
            'project_type' => $this->value($data, 'project_type', 'projectType'),
            'budget' => $this->value($data, 'budget'),
            'timeline' => $this->value($data, 'timeline'),
            'message' => $this->value($data, 'message', 'description'),
        ];
        $clean = $this->validate($input, [
            'name' => ['required' => true, 'min' => 2, 'max' => 120],
            'email' => ['required' => true, 'email' => true, 'max' => 190],
            'phone' => ['max' => 40],
            'project_type' => ['required' => true, 'max' => 120],
            'budget' => ['max' => 80],
            'timeline' => ['max' => 80],
            'message' => ['required' => true, 'min' => 10, 'max' => 5000],
        ]);

        $id = $this->db->insert(
            'INSERT INTO contact_messages (name, email, phone, project_type, budget, timeline, message) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [$clean['name'], $clean['email'], $clean['phone'], $clean['project_type'], $clean['budget'], $clean['timeline'], $clean['message']]
        );

        $body = "New contact request #{$id}\n\nName: {$clean['name']}\nEmail: {$clean['email']}\nPhone: {$clean['phone']}\nProject: {$clean['project_type']}\nBudget: {$clean['budget']}\nTimeline: {$clean['timeline']}\n\n{$clean['message']}";
        $emailSent = $this->mailer->notify('New contact request - CREATIVEWEB TECHNOLOGIES LIMITED', $body, $clean['email']);

        Http::json([
            'message' => 'Your message has been received.',
            'reference' => 'CWT-C-' . $id,
            'email_notification' => $emailSent ? 'sent' : 'stored',
        ], 201);
    }

    private function quote(): never
    {
        $this->auth->verifyCsrf();
        $data = Http::body();
        $input = [
            'name' => $this->value($data, 'name'),
            'email' => $this->value($data, 'email'),
            'phone' => $this->value($data, 'phone'),
            'company' => $this->value($data, 'company'),
            'project_type' => $this->value($data, 'project_type', 'projectType'),
            'description' => $this->value($data, 'description'),
            'budget' => $this->value($data, 'budget'),
            'timeline' => $this->value($data, 'timeline'),
        ];
        $clean = $this->validate($input, [
            'name' => ['required' => true, 'min' => 2, 'max' => 120],
            'email' => ['required' => true, 'email' => true, 'max' => 190],
            'phone' => ['max' => 40],
            'company' => ['max' => 120],
            'project_type' => ['required' => true, 'max' => 120],
            'description' => ['required' => true, 'min' => 10, 'max' => 5000],
            'budget' => ['required' => true, 'max' => 80],
            'timeline' => ['required' => true, 'max' => 80],
        ]);

        $id = $this->db->insert(
            'INSERT INTO quote_requests (name, email, phone, company, project_type, description, budget, timeline) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [$clean['name'], $clean['email'], $clean['phone'], $clean['company'], $clean['project_type'], $clean['description'], $clean['budget'], $clean['timeline']]
        );

        $body = "New quote request #{$id}\n\nName: {$clean['name']}\nEmail: {$clean['email']}\nPhone: {$clean['phone']}\nCompany: {$clean['company']}\nProject: {$clean['project_type']}\nBudget: {$clean['budget']}\nTimeline: {$clean['timeline']}\n\n{$clean['description']}";
        $emailSent = $this->mailer->notify('New quote request - CREATIVEWEB TECHNOLOGIES LIMITED', $body, $clean['email']);

        Http::json([
            'message' => 'Your quote request has been received.',
            'reference' => 'CWT-Q-' . $id,
            'email_notification' => $emailSent ? 'sent' : 'stored',
        ], 201);
    }

    private function registerStudent(): never
    {
        $this->auth->verifyCsrf();
        $data = Http::body();
        $input = [
            'name' => $this->value($data, 'name'),
            'email' => $this->value($data, 'email'),
            'phone' => $this->value($data, 'phone'),
            'password' => (string) ($data['password'] ?? ''),
            'password_confirmation' => (string) ($data['password_confirmation'] ?? ''),
            'course_id' => $this->value($data, 'course_id', 'courseId'),
        ];
        $clean = $this->validate($input, [
            'name' => ['required' => true, 'min' => 2, 'max' => 120],
            'email' => ['required' => true, 'email' => true, 'max' => 190],
            'phone' => ['required' => true, 'min' => 7, 'max' => 40],
            'password' => ['required' => true, 'min' => 8, 'max' => 200],
            'course_id' => [],
        ]);

        if ($clean['password'] !== $input['password_confirmation']) {
            Http::fail('Passwords do not match.', 422, ['password_confirmation' => 'Passwords do not match.']);
        }

        $existing = $this->db->scalar('SELECT COUNT(*) FROM students WHERE email = ?', [$clean['email']]);
        $adminExisting = $this->db->scalar('SELECT COUNT(*) FROM admins WHERE email = ?', [$clean['email']]);
        if ((int) $existing > 0 || (int) $adminExisting > 0) {
            Http::fail('An account with this email already exists.', 409, ['email' => 'This email is already registered.']);
        }

        $studentId = $this->db->insert(
            'INSERT INTO students (name, email, phone, password_hash) VALUES (?, ?, ?, ?)',
            [$clean['name'], $clean['email'], $clean['phone'], password_hash($clean['password'], PASSWORD_DEFAULT)]
        );

        $courseId = (int) $clean['course_id'];
        if ($courseId > 0) {
            $course = $this->db->one('SELECT id FROM courses WHERE id = ? AND active = 1 LIMIT 1', [$courseId]);
            if ($course !== null) {
                $this->db->execute(
                    'INSERT IGNORE INTO enrollments (student_id, course_id, status) VALUES (?, ?, ?)',
                    [$studentId, $courseId, 'pending_payment']
                );
            }
        }

        $session = $this->auth->login('student', $studentId);
        $verification = $this->verification->issueAndSend($studentId, $clean['name'], $clean['email']);
        $payload = [
            'message' => 'Your academy account has been created. Check your email to verify your address.',
            'user' => [
                'id' => $studentId,
                'name' => $clean['name'],
                'email' => $clean['email'],
                'role' => 'student',
                'email_verified' => false,
            ],
            'csrf_token' => $session['csrf_token'],
            'verification_email_sent' => $verification['sent'],
        ];
        if (!Config::isProduction()) {
            $payload['dev_verification_token'] = $verification['token'];
        }
        Http::json($payload, 201);
    }

    private function verifyEmail(): never
    {
        $this->auth->verifyCsrf();
        $token = $this->value(Http::body(), 'token');
        $result = $this->verification->verify($token);
        $session = $this->auth->login('student', (int) $result['student_id']);

        Http::json([
            'message' => 'Email address verified.',
            'csrf_token' => $session['csrf_token'],
            'user' => [
                'id' => (int) $result['student_id'],
                'name' => $this->db->scalar('SELECT name FROM students WHERE id = ?', [$result['student_id']]),
                'email' => $result['email'],
                'role' => 'student',
                'email_verified' => true,
            ],
        ]);
    }

    private function resendVerification(): never
    {
        $this->auth->verifyCsrf();
        $user = $this->auth->requireUser('student');
        $verification = $this->verification->resend((int) $user['id']);
        $payload = [
            'message' => 'A new verification email has been sent.',
            'verification_email_sent' => $verification['sent'],
        ];
        if (!Config::isProduction()) {
            $payload['dev_verification_token'] = $verification['token'];
        }
        Http::json($payload);
    }

    private function studentEnrollments(): never
    {
        $user = $this->auth->requireUser('student');
        $rows = $this->db->all(
            'SELECT e.id AS enrollment_id, e.status AS enrollment_status, e.created_at, c.id AS course_id, c.title, c.slug, c.level, c.duration_label, c.skills, c.price_ngn, (SELECT p.tx_ref FROM payments p WHERE p.enrollment_id = e.id ORDER BY p.id DESC LIMIT 1) AS tx_ref, COALESCE(SUM(CASE WHEN p.status = ? THEN p.amount_ngn ELSE 0 END), 0) AS amount_paid, SUM(CASE WHEN p.status = ? THEN 1 ELSE 0 END) AS paid_count FROM enrollments e JOIN courses c ON c.id = e.course_id LEFT JOIN payments p ON p.enrollment_id = e.id WHERE e.student_id = ? GROUP BY e.id, c.id ORDER BY e.id DESC',
            ['successful', 'successful', $user['id']]
        );

        $enrollments = array_map(static function (array $row): array {
            return [
                'enrollment_id' => (int) $row['enrollment_id'],
                'course_id' => (int) $row['course_id'],
                'title' => (string) $row['title'],
                'slug' => (string) $row['slug'],
                'level' => (string) $row['level'],
                'duration_label' => (string) $row['duration_label'],
                'skills' => $row['skills'] === null ? [] : (json_decode((string) $row['skills'], true) ?: []),
                'price_ngn' => $row['price_ngn'] === null ? null : (float) $row['price_ngn'],
                'tx_ref' => $row['tx_ref'] === null ? null : (string) $row['tx_ref'],
                'amount_paid' => (float) $row['amount_paid'],
                'payment_status' => (int) $row['paid_count'] > 0 ? 'paid' : 'pending',
                'enrollment_status' => (string) $row['enrollment_status'],
                'created_at' => (string) $row['created_at'],
            ];
        }, $rows);

        Http::json(['enrollments' => $enrollments]);
    }

    private function studentNotes(): never
    {
        $user = $this->auth->requireUser('student');
        $rows = $this->db->all(
            'SELECT n.id, n.title, n.original_name, n.file_size, n.created_at, c.title AS course_title, c.slug AS course_slug FROM course_notes n LEFT JOIN courses c ON c.id = n.course_id WHERE n.student_id = ? OR (n.student_id IS NULL AND n.course_id IS NOT NULL AND n.course_id IN (SELECT e.course_id FROM enrollments e WHERE e.student_id = ?)) ORDER BY n.id DESC LIMIT 200',
            [$user['id'], $user['id']]
        );

        $notes = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'filename' => (string) $row['original_name'],
                'file_size' => (int) $row['file_size'],
                'course_title' => $row['course_title'] === null ? null : (string) $row['course_title'],
                'course_slug' => $row['course_slug'] === null ? null : (string) $row['course_slug'],
                'created_at' => (string) $row['created_at'],
                'download_path' => '/notes/' . (int) $row['id'] . '/download',
            ];
        }, $rows);

        Http::json(['notes' => $notes]);
    }

    private function studentSubmissions(): never
    {
        $user = $this->auth->requireUser('student');
        $rows = $this->db->all(
            'SELECT s.id, s.title, s.message, s.course_id, s.original_name, s.file_size, s.status, s.admin_remark, s.reviewed_at, s.created_at, c.title AS course_title, CASE WHEN s.file_data IS NULL THEN 0 ELSE 1 END AS has_file FROM student_submissions s LEFT JOIN courses c ON c.id = s.course_id WHERE s.student_id = ? ORDER BY s.id DESC LIMIT 200',
            [$user['id']]
        );

        $submissions = array_map(static function (array $row): array {
            $hasFile = (int) $row['has_file'] === 1;
            return [
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'message' => $row['message'] === null ? '' : (string) $row['message'],
                'course_id' => $row['course_id'] === null ? null : (int) $row['course_id'],
                'course_title' => $row['course_title'] === null ? null : (string) $row['course_title'],
                'filename' => $row['original_name'] === null ? null : (string) $row['original_name'],
                'file_size' => (int) $row['file_size'],
                'status' => (string) $row['status'],
                'admin_remark' => $row['admin_remark'] === null ? null : (string) $row['admin_remark'],
                'reviewed_at' => $row['reviewed_at'] === null ? null : (string) $row['reviewed_at'],
                'created_at' => (string) $row['created_at'],
                'has_file' => $hasFile,
                'download_path' => $hasFile ? '/submissions/' . (int) $row['id'] . '/download' : null,
            ];
        }, $rows);

        Http::json(['submissions' => $submissions]);
    }

    private function createSubmission(): never
    {
        $this->auth->verifyCsrf();
        $user = $this->auth->requireUser('student');
        $data = Http::body();

        $title = $this->value($data, 'title');
        if ($title === '') {
            $title = 'Student note ' . date('Y-m-d H:i');
        }
        if (strlen($title) > 160) {
            Http::fail('The note title is too long.', 422, ['title' => 'Use 160 characters or fewer.']);
        }

        $message = trim((string) ($data['message'] ?? ''));
        if (strlen($message) > 5000) {
            Http::fail('The note message is too long.', 422, ['message' => 'Use 5000 characters or fewer.']);
        }

        $courseId = (int) $this->value($data, 'course_id', 'courseId');
        if ($courseId > 0) {
            $course = $this->db->one('SELECT id FROM courses WHERE id = ? LIMIT 1', [$courseId]);
            if ($course === null) {
                Http::fail('Course not found.', 404);
            }
            $enrolled = (int) $this->db->scalar(
                'SELECT COUNT(*) FROM enrollments WHERE student_id = ? AND course_id = ?',
                [$user['id'], $courseId]
            );
            if ($enrolled === 0) {
                Http::fail('You can only attach a note to a course you are enrolled in.', 422);
            }
        }

        $file = $this->uploadFile($data);
        if ($message === '' && $file === null) {
            Http::fail('Write a note or attach a PDF before submitting.', 422, ['message' => 'Add a message or attach a PDF.']);
        }

        $id = $this->db->insert(
            'INSERT INTO student_submissions (student_id, course_id, title, message, original_name, mime_type, file_size, file_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $user['id'],
                $courseId > 0 ? $courseId : null,
                $title,
                $message === '' ? null : $message,
                $file['name'] ?? null,
                $file['mime'] ?? null,
                $file['size'] ?? 0,
                $file['data'] ?? null,
            ]
        );

        Http::json(['message' => 'Your note has been submitted for review.', 'id' => $id], 201);
    }

    private function downloadNote(int $id): never
    {
        $session = $this->auth->current();
        if ($session === null || $session['user_type'] === '' || $session['user_id'] <= 0) {
            Http::fail('Authentication required.', 401);
        }

        $row = $this->db->one(
            'SELECT id, course_id, student_id, original_name, mime_type, file_data FROM course_notes WHERE id = ? LIMIT 1',
            [$id]
        );
        if ($row === null || $row['file_data'] === null) {
            Http::fail('Note not found.', 404);
        }

        if ($session['user_type'] === 'admin') {
            $this->auth->requireAdmin();
        } else {
            $user = $this->auth->requireUser('student');
            $allowed = (int) $row['student_id'] === (int) $user['id'];
            if (!$allowed && $row['student_id'] === null && $row['course_id'] !== null) {
                $enrolled = (int) $this->db->scalar(
                    'SELECT COUNT(*) FROM enrollments WHERE student_id = ? AND course_id = ?',
                    [$user['id'], (int) $row['course_id']]
                );
                $allowed = $enrolled > 0;
            }
            if (!$allowed) {
                Http::fail('Note not found.', 404);
            }
        }

        Http::file(
            (string) $row['file_data'],
            (string) ($row['mime_type'] ?: 'application/pdf'),
            (string) $row['original_name'],
            true
        );
    }

    private function downloadSubmission(int $id): never
    {
        $session = $this->auth->current();
        if ($session === null || $session['user_type'] === '' || $session['user_id'] <= 0) {
            Http::fail('Authentication required.', 401);
        }

        $row = $this->db->one(
            'SELECT id, student_id, original_name, mime_type, file_data FROM student_submissions WHERE id = ? LIMIT 1',
            [$id]
        );
        if ($row === null || $row['file_data'] === null) {
            Http::fail('Submission file not found.', 404);
        }

        if ($session['user_type'] === 'admin') {
            $this->auth->requireAdmin();
        } else {
            $user = $this->auth->requireUser('student');
            if ((int) $row['student_id'] !== (int) $user['id']) {
                Http::fail('Submission file not found.', 404);
            }
        }

        Http::file(
            (string) $row['file_data'],
            (string) ($row['mime_type'] ?: 'application/pdf'),
            (string) $row['original_name'],
            true
        );
    }

    private function createEnrollment(): never
    {
        $this->auth->verifyCsrf();
        $user = $this->auth->requireUser('student');
        $courseId = (int) $this->value(Http::body(), 'course_id', 'courseId');
        $course = $this->db->one('SELECT id FROM courses WHERE id = ? AND active = 1 LIMIT 1', [$courseId]);
        if ($course === null) {
            Http::fail('Course not found.', 404);
        }

        $existing = $this->db->one('SELECT id, status FROM enrollments WHERE student_id = ? AND course_id = ? LIMIT 1', [$user['id'], $courseId]);
        if ($existing !== null) {
            Http::json(['message' => 'You are already enrolled.', 'enrollment_id' => (int) $existing['id']]);
        }

        $id = $this->db->insert(
            'INSERT INTO enrollments (student_id, course_id, status) VALUES (?, ?, ?)',
            [$user['id'], $courseId, 'pending_payment']
        );
        Http::json(['message' => 'Enrolment created.', 'enrollment_id' => $id], 201);
    }

    private function initializePayment(): never
    {
        $this->auth->verifyCsrf();
        $user = $this->auth->requireUser('student');
        if (!$user['email_verified']) {
            Http::fail('Verify your email address before making a payment.', 403);
        }
        $enrollmentId = (int) $this->value(Http::body(), 'enrollment_id', 'enrollmentId');

        $enrollment = $this->db->one(
            'SELECT e.id, e.student_id, e.status, c.title, c.price_ngn, s.name, s.email, s.phone FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN students s ON s.id = e.student_id WHERE e.id = ? LIMIT 1',
            [$enrollmentId]
        );
        if ($enrollment === null || (int) $enrollment['student_id'] !== (int) $user['id']) {
            Http::fail('Enrolment not found.', 404);
        }
        if ($enrollment['price_ngn'] === null || (float) $enrollment['price_ngn'] <= 0) {
            Http::fail('The course fee has not been configured yet. Please contact the academy.', 422);
        }
        if (!$this->payments->configured()) {
            Http::fail('Online payments are not configured yet. Please contact the academy.', 503);
        }

        $txRef = 'CWT-' . $enrollmentId . '-' . strtoupper(bin2hex(random_bytes(6)));
        $amount = round((float) $enrollment['price_ngn'], 2);
        $paymentId = $this->db->insert(
            'INSERT INTO payments (enrollment_id, tx_ref, amount_ngn, currency, status) VALUES (?, ?, ?, ?, ?)',
            [$enrollmentId, $txRef, $amount, $this->payments->currencyCode(), 'pending']
        );

        try {
            $link = $this->payments->initialize(
                $txRef,
                $amount,
                (string) $enrollment['email'],
                (string) $enrollment['name'],
                (string) $enrollment['phone'],
                $enrollmentId
            );
        } catch (\Throwable $exception) {
            $this->db->execute("UPDATE payments SET status = 'failed' WHERE id = ?", [$paymentId]);
            Http::fail('Unable to start the payment session. Please try again.', 502);
        }

        $this->db->execute('UPDATE payments SET checkout_link = ? WHERE id = ?', [$link, $paymentId]);
        Http::json(['message' => 'Checkout session created.', 'checkout_url' => $link, 'tx_ref' => $txRef], 201);
    }

    private function applyVerification(array $payment, array $transaction, string $txRef): void
    {
        $status = strtolower((string) ($transaction['status'] ?? ''));
        $currency = strtoupper((string) ($transaction['currency'] ?? ''));
        $amount = (float) ($transaction['amount'] ?? 0);
        $expected = (float) ($payment['amount_ngn'] ?? 0);
        $returnedRef = (string) ($transaction['tx_ref'] ?? '');

        if ($status !== 'successful' || $returnedRef !== $txRef || $currency !== $this->payments->currencyCode() || $amount + 0.01 < $expected) {
            return;
        }

        $this->db->execute(
            "UPDATE payments SET status = 'successful', flutterwave_id = ?, flw_ref = ?, paid_at = ? WHERE id = ?",
            [
                $transaction['id'] ?? null,
                $transaction['flw_ref'] ?? null,
                date('Y-m-d H:i:s'),
                $payment['id'],
            ]
        );
        $this->db->execute("UPDATE enrollments SET status = 'paid' WHERE id = ?", [$payment['enrollment_id']]);
    }

    private function paymentCallback(): never
    {
        $txRef = Http::query('tx_ref');
        $transactionId = Http::query('transaction_id');
        $status = strtolower(Http::query('status'));

        if ($txRef !== '' && $status === 'successful' && $transactionId !== '') {
            $payment = $this->db->one('SELECT * FROM payments WHERE tx_ref = ? LIMIT 1', [$txRef]);
            if ($payment !== null) {
                try {
                    $transaction = $this->payments->verify($transactionId);
                    $this->applyVerification($payment, $transaction, $txRef);
                } catch (\Throwable) {
                }
            }
        }

        $result = $status === 'successful' ? 'verified' : 'cancelled';
        header('Location: ' . Config::frontendUrl() . '/student/enrollments?payment=' . $result);
        exit;
    }

    private function paymentWebhook(): never
    {
        $hash = $_SERVER['HTTP_VERIFY_HASH'] ?? $_SERVER['REDIRECT_VERIFY_HASH'] ?? '';
        $expected = Config::get('FLW_SECRET_HASH', '');
        if ($expected === '' || !is_string($hash) || !hash_equals($expected, $hash)) {
            Http::json(['message' => 'Invalid webhook signature.'], 401);
        }

        $payload = Http::body();
        $eventType = (string) ($payload['event']['type'] ?? '');
        $data = $payload['data'] ?? [];
        if (!is_array($data)) {
            $data = [];
        }
        $transactionId = (string) ($data['id'] ?? '');
        $flwRef = (string) ($data['flw_ref'] ?? '');
        $eventKey = $transactionId . ':' . $eventType . ':' . $flwRef;

        $seen = (int) $this->db->scalar('SELECT COUNT(*) FROM webhook_events WHERE event_key = ?', [$eventKey]);
        if ($seen > 0) {
            Http::json(['message' => 'Duplicate webhook ignored.'], 200);
        }

        $this->db->execute(
            'INSERT INTO webhook_events (event_key, payload) VALUES (?, ?)',
            [$eventKey, json_encode($payload, JSON_UNESCAPED_SLASHES)]
        );

        if ($eventType === 'charge.completed' && $transactionId !== '' && $this->payments->configured()) {
            $txRef = (string) ($data['tx_ref'] ?? '');
            $payment = $this->db->one('SELECT * FROM payments WHERE tx_ref = ? LIMIT 1', [$txRef]);
            if ($payment !== null) {
                try {
                    $transaction = $this->payments->verify($transactionId);
                    $this->applyVerification($payment, $transaction, $txRef);
                } catch (\Throwable) {
                    Http::json(['message' => 'Webhook received; verification failed.'], 200);
                }
            }
        }

        Http::json(['message' => 'Webhook received.'], 200);
    }

    private function verifyPaymentByReference(string $txRef): never
    {
        $this->auth->verifyCsrf();
        $user = $this->auth->requireUser('student');
        $payment = $this->db->one(
            'SELECT p.* FROM payments p JOIN enrollments e ON e.id = p.enrollment_id WHERE p.tx_ref = ? AND e.student_id = ? LIMIT 1',
            [$txRef, $user['id']]
        );
        if ($payment === null) {
            Http::fail('Payment not found.', 404);
        }
        if ($payment['flutterwave_id'] === null || (string) $payment['flutterwave_id'] === '') {
            Http::fail('No provider transaction is linked to this payment yet.', 422);
        }
        if (!$this->payments->configured()) {
            Http::fail('Online payments are not configured yet.', 503);
        }

        try {
            $transaction = $this->payments->verify((string) $payment['flutterwave_id']);
        } catch (\Throwable) {
            Http::fail('Verification is temporarily unavailable.', 502);
        }
        $this->applyVerification($payment, $transaction, $txRef);
        Http::json(['message' => 'Payment status checked.']);
    }

    private function adminOverview(): array
    {
        return [
            'contacts' => (int) $this->db->scalar('SELECT COUNT(*) FROM contact_messages'),
            'pending_contacts' => (int) $this->db->scalar("SELECT COUNT(*) FROM contact_messages WHERE status = 'pending'"),
            'quotes' => (int) $this->db->scalar('SELECT COUNT(*) FROM quote_requests'),
            'pending_quotes' => (int) $this->db->scalar("SELECT COUNT(*) FROM quote_requests WHERE status = 'pending'"),
            'students' => (int) $this->db->scalar('SELECT COUNT(*) FROM students'),
            'courses' => (int) $this->db->scalar('SELECT COUNT(*) FROM courses WHERE active = 1'),
            'paid_enrollments' => (int) $this->db->scalar("SELECT COUNT(*) FROM enrollments WHERE status = 'paid'"),
            'revenue_ngn' => (float) $this->db->scalar("SELECT COALESCE(SUM(amount_ngn), 0) FROM payments WHERE status = 'successful'"),
        ];
    }

    private function adminRequests(): array
    {
        $type = Http::query('type', 'contact');
        if (!in_array($type, ['contact', 'quote'], true)) {
            Http::fail('Unknown request type.', 400);
        }
        $status = Http::query('status');
        $table = $type === 'contact' ? 'contact_messages' : 'quote_requests';
        $sql = "SELECT * FROM {$table}";
        $params = [];
        if ($status !== '') {
            $sql .= ' WHERE status = ?';
            $params[] = $status;
        }
        $sql .= ' ORDER BY id DESC LIMIT 200';
        return ['type' => $type, 'requests' => $this->db->all($sql, $params)];
    }

    private function updateRequest(string $type, int $id): never
    {
        $this->auth->verifyCsrf();
        $table = $type === 'contact' ? 'contact_messages' : 'quote_requests';
        $row = $this->db->one("SELECT id FROM {$table} WHERE id = ? LIMIT 1", [$id]);
        if ($row === null) {
            Http::fail('Request not found.', 404);
        }
        $data = Http::body();
        $status = $this->value($data, 'status');
        if (!in_array($status, ['pending', 'contacted', 'closed'], true)) {
            Http::fail('Invalid status.', 422);
        }
        $notes = $this->value($data, 'admin_notes', 'adminNotes');
        $this->db->execute("UPDATE {$table} SET status = ?, admin_notes = ?, updated_at = NOW() WHERE id = ?", [$status, $notes, $id]);
        Http::json(['message' => 'Request updated.']);
    }

    private function adminStudents(): array
    {
        return $this->db->all(
            'SELECT s.id, s.name, s.email, s.phone, s.created_at, COUNT(e.id) AS enrollments, COALESCE(SUM(CASE WHEN p.status = ? THEN p.amount_ngn ELSE 0 END), 0) AS total_paid FROM students s LEFT JOIN enrollments e ON e.student_id = s.id LEFT JOIN payments p ON p.enrollment_id = e.id GROUP BY s.id ORDER BY s.id DESC',
            ['successful']
        );
    }

    private function updateStudent(int $id): never
    {
        $this->auth->verifyCsrf();
        $student = $this->db->one('SELECT id FROM students WHERE id = ? LIMIT 1', [$id]);
        if ($student === null) {
            Http::fail('Student not found.', 404);
        }
        $data = Http::body();
        $name = $this->value($data, 'name');
        $phone = $this->value($data, 'phone');
        if ($name === '') {
            Http::fail('Name is required.', 422);
        }
        $this->db->execute('UPDATE students SET name = ?, phone = ?, updated_at = NOW() WHERE id = ?', [$name, $phone, $id]);
        Http::json(['message' => 'Student updated.']);
    }

    private function adminCourses(): array
    {
        return $this->db->all('SELECT * FROM courses ORDER BY sort_order, id');
    }

    private function coursePayload(array $data, bool $creating): array
    {
        $rules = [
            'title' => ['required' => true, 'min' => 2, 'max' => 160],
            'slug' => ['required' => true, 'max' => 160],
            'description' => ['required' => true, 'min' => 10, 'max' => 5000],
            'level' => ['max' => 40],
            'duration_label' => ['max' => 60],
        ];
        if ($creating) {
            $rules['slug']['min'] = 2;
        }
        $clean = $this->validate($data, $rules);
        $clean['slug'] = preg_replace('/[^a-z0-9-]/', '', strtolower($clean['slug'])) ?: '';
        if ($clean['slug'] === '') {
            Http::fail('A valid slug is required.', 422, ['slug' => 'Use lowercase letters, numbers and hyphens.']);
        }
        $price = $data['price_ngn'] ?? null;
        $clean['price_ngn'] = ($price === null || trim((string) $price) === '') ? null : max(0, (float) $price);
        $clean['active'] = isset($data['active']) && filter_var($data['active'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $clean['objectives'] = json_encode($this->inputList($data['objectives'] ?? []), JSON_UNESCAPED_UNICODE);
        $clean['skills'] = json_encode($this->inputList($data['skills'] ?? []), JSON_UNESCAPED_UNICODE);
        $clean['sort_order'] = (int) ($data['sort_order'] ?? 0);
        return $clean;
    }

    private function createCourse(): never
    {
        $data = Http::body();
        $data['slug'] = $this->value($data, 'slug');
        $data['title'] = $this->value($data, 'title');
        $data['description'] = $this->value($data, 'description');
        $data['level'] = $this->value($data, 'level', 'duration_label') === '' ? 'Foundational' : $this->value($data, 'level');
        $data['duration_label'] = $this->value($data, 'duration_label', 'duration');
        $clean = $this->coursePayload($data, true);

        $exists = $this->db->scalar('SELECT COUNT(*) FROM courses WHERE slug = ?', [$clean['slug']]);
        if ((int) $exists > 0) {
            Http::fail('A course with this slug already exists.', 409, ['slug' => 'This slug is already in use.']);
        }

        $this->db->execute(
            'INSERT INTO courses (slug, title, description, objectives, skills, level, duration_label, price_ngn, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$clean['slug'], $clean['title'], $clean['description'], $clean['objectives'], $clean['skills'], $clean['level'], $clean['duration_label'], $clean['price_ngn'], $clean['active'], $clean['sort_order']]
        );
        Http::json(['message' => 'Course created.'], 201);
    }

    private function updateCourse(int $id): never
    {
        $course = $this->db->one('SELECT id FROM courses WHERE id = ? LIMIT 1', [$id]);
        if ($course === null) {
            Http::fail('Course not found.', 404);
        }
        $data = Http::body();
        $data['slug'] = $this->value($data, 'slug');
        $data['title'] = $this->value($data, 'title');
        $data['description'] = $this->value($data, 'description');
        $data['level'] = $this->value($data, 'level');
        $data['duration_label'] = $this->value($data, 'duration_label', 'duration');
        $clean = $this->coursePayload($data, false);

        $duplicate = $this->db->scalar('SELECT COUNT(*) FROM courses WHERE slug = ? AND id <> ?', [$clean['slug'], $id]);
        if ((int) $duplicate > 0) {
            Http::fail('A course with this slug already exists.', 409, ['slug' => 'This slug is already in use.']);
        }

        $this->db->execute(
            'UPDATE courses SET slug = ?, title = ?, description = ?, objectives = ?, skills = ?, level = ?, duration_label = ?, price_ngn = ?, active = ?, sort_order = ?, updated_at = NOW() WHERE id = ?',
            [$clean['slug'], $clean['title'], $clean['description'], $clean['objectives'], $clean['skills'], $clean['level'], $clean['duration_label'], $clean['price_ngn'], $clean['active'], $clean['sort_order'], $id]
        );
        Http::json(['message' => 'Course updated.']);
    }

    private function adminEnrollments(): array
    {
        return $this->db->all(
            'SELECT e.id, e.status, e.created_at, s.name AS student_name, s.email, c.title AS course_title, c.price_ngn, COALESCE(SUM(CASE WHEN p.status = ? THEN p.amount_ngn ELSE 0 END), 0) AS amount_paid FROM enrollments e JOIN students s ON s.id = e.student_id JOIN courses c ON c.id = e.course_id LEFT JOIN payments p ON p.enrollment_id = e.id GROUP BY e.id ORDER BY e.id DESC',
            ['successful']
        );
    }

    private function updateEnrollment(int $id): never
    {
        $enrollment = $this->db->one('SELECT id FROM enrollments WHERE id = ? LIMIT 1', [$id]);
        if ($enrollment === null) {
            Http::fail('Enrolment not found.', 404);
        }
        $status = $this->value(Http::body(), 'status');
        if (!in_array($status, ['pending_payment', 'paid', 'cancelled', 'completed'], true)) {
            Http::fail('Invalid status.', 422);
        }
        $this->db->execute('UPDATE enrollments SET status = ?, updated_at = NOW() WHERE id = ?', [$status, $id]);
        Http::json(['message' => 'Enrolment updated.']);
    }

    private function adminPayments(): array
    {
        return $this->db->all(
            'SELECT p.id, p.tx_ref, p.amount_ngn, p.currency, p.status, p.paid_at, p.created_at, s.name AS student_name, c.title AS course_title FROM payments p JOIN enrollments e ON e.id = p.enrollment_id JOIN students s ON s.id = e.student_id JOIN courses c ON c.id = e.course_id ORDER BY p.id DESC LIMIT 300'
        );
    }

    private function updatePayment(int $id): never
    {
        $payment = $this->db->one('SELECT * FROM payments WHERE id = ? LIMIT 1', [$id]);
        if ($payment === null) {
            Http::fail('Payment not found.', 404);
        }
        $data = Http::body();
        $status = $this->value($data, 'status');
        if (!in_array($status, ['pending', 'successful', 'failed', 'refunded'], true)) {
            Http::fail('Invalid status.', 422);
        }
        $amountRaw = $this->value($data, 'amount_ngn');
        $amount = $amountRaw === '' ? (float) $payment['amount_ngn'] : max(0, (float) $amountRaw);
        $paidAt = $status === 'successful' ? date('Y-m-d H:i:s') : null;

        $this->db->execute(
            'UPDATE payments SET status = ?, amount_ngn = ?, paid_at = ?, updated_at = NOW() WHERE id = ?',
            [$status, $amount, $paidAt, $id]
        );
        if ($status === 'successful') {
            $this->db->execute("UPDATE enrollments SET status = 'paid' WHERE id = ?", [$payment['enrollment_id']]);
        } elseif ($status === 'failed' || $status === 'refunded') {
            $this->db->execute("UPDATE enrollments SET status = 'pending_payment' WHERE id = ?", [$payment['enrollment_id']]);
        }
        Http::json(['message' => 'Payment updated.']);
    }

    private function adminNotes(): never
    {
        $rows = $this->db->all(
            'SELECT n.id, n.course_id, n.student_id, n.title, n.original_name, n.file_size, n.created_at, c.title AS course_title, s.name AS student_name, s.email AS student_email FROM course_notes n LEFT JOIN courses c ON c.id = n.course_id LEFT JOIN students s ON s.id = n.student_id ORDER BY n.id DESC LIMIT 300'
        );

        $notes = array_map(static function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'filename' => (string) $row['original_name'],
                'file_size' => (int) $row['file_size'],
                'course_id' => $row['course_id'] === null ? null : (int) $row['course_id'],
                'course_title' => $row['course_title'] === null ? null : (string) $row['course_title'],
                'student_id' => $row['student_id'] === null ? null : (int) $row['student_id'],
                'student_name' => $row['student_name'] === null ? null : (string) $row['student_name'],
                'student_email' => $row['student_email'] === null ? null : (string) $row['student_email'],
                'created_at' => (string) $row['created_at'],
                'download_path' => '/notes/' . (int) $row['id'] . '/download',
            ];
        }, $rows);

        Http::json([
            'notes' => $notes,
            'courses' => $this->db->all('SELECT id, title, slug FROM courses ORDER BY sort_order, id'),
            'students' => $this->db->all('SELECT id, name, email FROM students ORDER BY name'),
        ]);
    }

    private function createNote(): never
    {
        $admin = $this->auth->requireAdmin();
        $data = Http::body();

        $title = $this->value($data, 'title');
        if (strlen($title) < 2 || strlen($title) > 160) {
            Http::fail('Enter a note title between 2 and 160 characters.', 422, ['title' => 'Use 2 to 160 characters.']);
        }

        $courseId = (int) $this->value($data, 'course_id', 'courseId');
        $studentId = (int) $this->value($data, 'student_id', 'studentId');
        if ($courseId < 1 && $studentId < 1) {
            Http::fail('Choose a course or a student for this note.', 422, ['course_id' => 'Select a course or student.']);
        }

        if ($courseId > 0) {
            $course = $this->db->one('SELECT id FROM courses WHERE id = ? LIMIT 1', [$courseId]);
            if ($course === null) {
                Http::fail('Course not found.', 404);
            }
        }
        if ($studentId > 0) {
            $student = $this->db->one('SELECT id FROM students WHERE id = ? LIMIT 1', [$studentId]);
            if ($student === null) {
                Http::fail('Student not found.', 404);
            }
        }

        $file = $this->uploadFile($data);
        if ($file === null) {
            Http::fail('Attach a PDF note to upload.', 422, ['file' => 'Upload a PDF file.']);
        }

        $id = $this->db->insert(
            'INSERT INTO course_notes (course_id, student_id, title, original_name, mime_type, file_size, file_data, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $courseId > 0 ? $courseId : null,
                $studentId > 0 ? $studentId : null,
                $title,
                $file['name'],
                $file['mime'],
                $file['size'],
                $file['data'],
                (int) $admin['id'],
            ]
        );

        Http::json(['message' => 'PDF note uploaded.', 'id' => $id], 201);
    }

    private function deleteNote(int $id): never
    {
        $note = $this->db->one('SELECT id FROM course_notes WHERE id = ? LIMIT 1', [$id]);
        if ($note === null) {
            Http::fail('Note not found.', 404);
        }
        $this->db->execute('DELETE FROM course_notes WHERE id = ?', [$id]);
        Http::json(['message' => 'Note deleted.']);
    }

    private function adminSubmissions(): never
    {
        $rows = $this->db->all(
            'SELECT s.id, s.title, s.message, s.course_id, s.original_name, s.file_size, s.status, s.admin_remark, s.reviewed_at, s.created_at, CASE WHEN s.file_data IS NULL THEN 0 ELSE 1 END AS has_file, st.name AS student_name, st.email AS student_email, c.title AS course_title FROM student_submissions s JOIN students st ON st.id = s.student_id LEFT JOIN courses c ON c.id = s.course_id ORDER BY s.id DESC LIMIT 300'
        );

        $submissions = array_map(static function (array $row): array {
            $hasFile = (int) $row['has_file'] === 1;
            return [
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'message' => $row['message'] === null ? '' : (string) $row['message'],
                'course_title' => $row['course_title'] === null ? null : (string) $row['course_title'],
                'student_name' => (string) $row['student_name'],
                'student_email' => (string) $row['student_email'],
                'filename' => $row['original_name'] === null ? null : (string) $row['original_name'],
                'file_size' => (int) $row['file_size'],
                'status' => (string) $row['status'],
                'admin_remark' => $row['admin_remark'] === null ? null : (string) $row['admin_remark'],
                'reviewed_at' => $row['reviewed_at'] === null ? null : (string) $row['reviewed_at'],
                'created_at' => (string) $row['created_at'],
                'has_file' => $hasFile,
                'download_path' => $hasFile ? '/submissions/' . (int) $row['id'] . '/download' : null,
            ];
        }, $rows);

        Http::json(['submissions' => $submissions]);
    }

    private function updateSubmission(int $id): never
    {
        $admin = $this->auth->requireAdmin();
        $row = $this->db->one('SELECT id, admin_remark FROM student_submissions WHERE id = ? LIMIT 1', [$id]);
        if ($row === null) {
            Http::fail('Submission not found.', 404);
        }

        $data = Http::body();
        $rawRemark = $data['admin_remark'] ?? null;
        $remark = is_scalar($rawRemark) ? trim((string) $rawRemark) : (string) ($row['admin_remark'] ?? '');
        if (strlen($remark) > 5000) {
            Http::fail('The remark is too long.', 422, ['admin_remark' => 'Use 5000 characters or fewer.']);
        }

        $status = $this->value($data, 'status');
        if ($status === '') {
            $status = $remark !== '' ? 'reviewed' : 'submitted';
        }
        if (!in_array($status, ['submitted', 'reviewed'], true)) {
            Http::fail('Invalid submission status.', 422);
        }

        $reviewed = $status === 'reviewed';
        $this->db->execute(
            'UPDATE student_submissions SET admin_remark = ?, status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?',
            [
                $remark === '' ? null : $remark,
                $status,
                $reviewed ? (int) $admin['id'] : null,
                $reviewed ? date('Y-m-d H:i:s') : null,
                $id,
            ]
        );

        Http::json(['message' => 'Submission updated.']);
    }

    private function updateSettings(): never
    {
        Settings::update($this->db, Http::body());
        Settings::apply(Settings::load($this->db));
        Http::json([
            'message' => 'Settings saved.',
            'settings' => Settings::snapshot(),
        ]);
    }

    private function createAdmin(): never
    {
        $data = Http::body();
        $input = [
            'name' => $this->value($data, 'name'),
            'email' => $this->value($data, 'email'),
            'password' => (string) ($data['password'] ?? ''),
        ];
        $clean = $this->validate($input, [
            'name' => ['required' => true, 'min' => 2, 'max' => 120],
            'email' => ['required' => true, 'email' => true, 'max' => 190],
            'password' => ['required' => true, 'min' => 8, 'max' => 200],
        ]);
        $exists = $this->db->scalar('SELECT COUNT(*) FROM admins WHERE email = ?', [$clean['email']]);
        if ((int) $exists > 0) {
            Http::fail('An admin with this email already exists.', 409);
        }
        $this->db->execute(
            'INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [$clean['name'], $clean['email'], password_hash($clean['password'], PASSWORD_DEFAULT), 'admin']
        );
        Http::json(['message' => 'Administrator created.'], 201);
    }
}
