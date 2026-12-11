# HIVE — Student Housing & Roommate Matching Platform

**HIVE** is a web-based student housing discovery, listing management, real-time messaging, and roommate-matching platform built for Polytechnic University of the Philippines (PUP) students ("Seekers") and verified property owners ("Keepers").

---

## Core Features

### 1. Role-Based Access, Verification & OTP Password Recovery
* **PUP Seekers (`user_code = 1`):** Browse verified listings, filter rooms by property/housing type/rent, inquire directly with Keepers, and match with compatible roommates.
* **Keepers (`user_code = 2`):** Post and manage housing listings, upload/delete room photos, set primary cover images, and respond to Seeker inquiries.
* **Administrators (`user_code = 3`):** Review and verify uploaded PUP Certificates of Registration (COR) and Keeper government IDs before unlocking messaging and listing capabilities.
* **3-Step OTP Password Recovery (`forgot_password.php`, `verify_reset_otp.php`, `reset_password.php`):** Self-service account recovery flow (`Email` → `Verify OTP` → `Reset Password`) backed by a MySQL `password_resets` table with SHA-256 hashed 6-digit OTPs/reset tokens, 10-minute expiration windows, attempt limits, and Brevo SMTP email delivery.

### 2. Housing Discovery, 3D Area Map & Listing Management (`HivesHub`, `MapPage`, `room_details.php`, `my_listings.php`, `post_listing.php`)
* **Multi-Criteria Search:** Filter rooms by property/building, housing type, listing purpose, monthly rent range, furnishing, minimum rating, inclusions, and house rules.
* **Interactive 3D Area Map (`/map`):** MapLibre GL JS 3D campus and neighborhood map covering 7 key Sta. Mesa dormitories and street zones (`El Pueblo Manila`, `Maui Oasis`, `Covent Garden`, `Silk Residences`, `Futura Centro`, `Anonas St.`, and `Teresa St.`) with 3D building extrusion highlights, hover street zones, a floating amenities preview modal, and direct launch from the **View 3D Area Map** shortcut inside Hives Hub filters.
* **Cloudflare R2 Media Storage (`r2_storage.php`):** Secure S3-compatible object storage using the AWS SDK for PHP (`aws/aws-sdk-php`) with presigned URLs (`getR2SignedUrl()`), multi-photo uploads (`uploadToR2()`), permanent object deletion (`deleteFromR2()`), and cover photo selection.

### 3. Real-Time Messaging & Offline Email Alerts (`chat.php`, `mailer.php`)
* **Live Conversation Hub:** Two-pane messaging interface organized by listing inquiry thread, featuring 3-second AJAX polling, live `"Sent"` / `"Seen"` read receipts (`is_read`), and unread badge counters.
* **Activity Tracking & Brevo SMTP Alerts:** Tracks user presence via `last_active_at` across core pages. When a recipient is offline for more than 2 minutes, PHPMailer (`phpmailer/phpmailer`) sends a formatted HTML notification via Brevo SMTP (`smtp-relay.brevo.com`) with a 15-minute cooldown (`last_notified_at`) per thread.

### 4. BuzzBot AI Housing Assistant (`chatbot_widget.php`)
* **Context-Aware Guidance:** Embedded floating assistant powered by the **Google Gemini API** (`gemini-3.5-flash-lite`) to help students navigate PUP Sta. Mesa housing options, rental budgeting, and platform workflows.

---

## Tech Stack & Integrations

| Layer | Technologies / Services |
| :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS, MapLibre GL JS (3D Maps), Fetch API |
| **Backend** | PHP 8.x (MySQLi Prepared Statements), Composer |
| **Database** | MySQL / MariaDB (`Asia/Manila` timezone synchronized) |
| **Object Storage** | Cloudflare R2 (`aws/aws-sdk-php`) |
| **Transactional Email** | Brevo SMTP (`phpmailer/phpmailer`) |
| **AI Assistant** | Google Gemini API (`gemini-3.5-flash-lite`) |

---

## Project Structure

```text
hive/
├── api/
│   ├── forgot_password.php      # Step 1: Generate & email 6-digit recovery OTP
│   ├── verify_reset_otp.php     # Step 2: Verify OTP & issue short-lived reset token
│   └── reset_password.php       # Step 3: Validate reset token & update password_hash
├── admin_dashboard.php          # ID & PUP COR verification panel
├── chat.php                     # Real-time AJAX messaging & thread hub
├── chatbot_widget.php           # BuzzBot AI assistant UI & Gemini endpoint
├── config_secrets.example.php   # Safe environment/API key template
├── db_connect.php               # MySQLi connection & Asia/Manila timezone config
├── hives_hub.php                # Main student housing feed & search filters
├── login.php / register.php     # Authentication & role onboarding
├── mailer.php                   # PHPMailer + Brevo SMTP HTML email & OTP sender
├── my_listings.php              # Keeper listing editor & R2 photo manager
├── post_listing.php             # New listing creation form
├── r2_storage.php               # Cloudflare R2 upload, delete & signed URL helpers
├── room_details.php             # Detailed room view & inquiry launcher
├── settings.php                 # Account & profile settings
├── CHANGELOG.md                 # Version release notes
└── composer.json                # PHP dependencies (AWS SDK, PHPMailer)
```

---

## Local Setup & Installation

### 1. Prerequisites
* **XAMPP** (Apache + MySQL/MariaDB + PHP 8.1+)
* **Composer** (PHP dependency manager)

### 2. Clone & Install Dependencies
Place the repository inside your XAMPP `htdocs` directory and install Composer packages (`aws/aws-sdk-php` and `phpmailer/phpmailer`):

```bash
git clone [https://github.com/jedelxx/hive.git](https://github.com/jedelxx/hive.git) C:\xampp\htdocs\hive
cd C:\xampp\htdocs\hive
composer install
```