-- ProjectX — MySQL / MariaDB schema
-- Works on MySQL 5.7+, MySQL 8, and MariaDB 10.4+ (Hostinger).
-- Import once in phpMyAdmin (Import tab) or run: npm run db:setup
--
-- Times are stored in UTC. Lists (technologies, features, …) are JSON arrays.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Colleges and their departments are created by the administrator.
-- Innovators can only register under a college/department listed here.
CREATE TABLE IF NOT EXISTS colleges (
  id          VARCHAR(64)  NOT NULL,
  name        VARCHAR(255) NOT NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_colleges_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
  id          VARCHAR(64)  NOT NULL,
  college_id  VARCHAR(64)  NOT NULL,
  name        VARCHAR(150) NOT NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_college_name (college_id, name),
  CONSTRAINT fk_departments_college FOREIGN KEY (college_id) REFERENCES colleges (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roles:
--   admin       platform administrator, signs in with login_id (e.g. ProjectXSA)
--   college     college login created by the admin, signs in with login_id
--   department  department login created by the admin, signs in with login_id
--   student     innovator who registered themselves, signs in with email
CREATE TABLE IF NOT EXISTS users (
  id                VARCHAR(64)  NOT NULL,
  login_id          VARCHAR(64)  NULL,
  email             VARCHAR(255) NULL,
  password_hash     VARCHAR(255) NOT NULL,
  name              VARCHAR(150) NOT NULL,
  college_id        VARCHAR(64)  NULL,
  department_id     VARCHAR(64)  NULL,
  college           VARCHAR(255) NOT NULL DEFAULT '',
  roll_number       VARCHAR(100) NULL,
  department        VARCHAR(150) NOT NULL DEFAULT '',
  mobile            VARCHAR(30)  NULL,
  bio               TEXT         NULL,
  avatar_url        TEXT         NULL,
  role              ENUM('student', 'department', 'college', 'admin') NOT NULL DEFAULT 'student',
  status            ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  linkedin_url      TEXT         NULL,
  github_url        TEXT         NULL,
  portfolio_url     TEXT         NULL,
  show_email        TINYINT(1)   NOT NULL DEFAULT 1,
  show_mobile       TINYINT(1)   NOT NULL DEFAULT 0,
  show_roll_number  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at        DATETIME(3)  NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_login_id (login_id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_college_roll (college_id, roll_number),
  KEY idx_users_department (department_id),
  CONSTRAINT fk_users_college    FOREIGN KEY (college_id)    REFERENCES colleges (id)    ON DELETE RESTRICT,
  CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  name        VARCHAR(100) NOT NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id                         VARCHAR(64)  NOT NULL,
  publisher_id               VARCHAR(64)  NOT NULL,
  title                      VARCHAR(255) NOT NULL,
  short_description          TEXT         NOT NULL,
  detailed_description       MEDIUMTEXT   NOT NULL,
  category                   VARCHAR(100) NOT NULL,
  technologies               JSON         NOT NULL,
  programming_languages      JSON         NULL,
  frameworks                 JSON         NULL,
  libraries                  JSON         NULL,
  tools                      JSON         NULL,
  hardware_components        JSON         NULL,
  problem_statement          TEXT         NOT NULL,
  proposed_solution          TEXT         NOT NULL,
  features                   JSON         NOT NULL,
  real_world_use_cases       JSON         NOT NULL,
  target_audience            TEXT         NOT NULL,
  future_improvements        TEXT         NULL,
  how_it_works               MEDIUMTEXT   NOT NULL,
  installation_instructions  MEDIUMTEXT   NULL,
  setup_requirements         TEXT         NULL,
  step_by_step_usage         JSON         NULL,
  github_url                 TEXT         NULL,
  live_url                   TEXT         NULL,
  documentation_url          TEXT         NULL,
  demo_video_url             TEXT         NULL,
  screenshots                JSON         NOT NULL,
  is_team_project            TINYINT(1)   NOT NULL DEFAULT 0,
  team_members               JSON         NULL,
  status                     ENUM('published', 'draft', 'under_review', 'rejected') NOT NULL DEFAULT 'published',
  featured                   TINYINT(1)   NOT NULL DEFAULT 0,
  views_count                INT          NOT NULL DEFAULT 0,
  created_at                 DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at                 DATETIME(3)  NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_projects_publisher (publisher_id),
  KEY idx_projects_status_created (status, created_at),
  CONSTRAINT fk_projects_publisher FOREIGN KEY (publisher_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS likes (
  id          VARCHAR(64) NOT NULL,
  project_id  VARCHAR(64) NOT NULL,
  user_id     VARCHAR(64) NOT NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_likes_project_user (project_id, user_id),
  KEY idx_likes_user (user_id),
  CONSTRAINT fk_likes_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_likes_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per person who opened an innovation: the visitor count, and "someone
-- visited" is sent only on a person's first visit
CREATE TABLE IF NOT EXISTS project_visits (
  project_id  VARCHAR(64) NOT NULL,
  user_id     VARCHAR(64) NOT NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (project_id, user_id),
  KEY idx_project_visits_user (user_id),
  CONSTRAINT fk_visits_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_visits_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_projects (
  id          VARCHAR(64) NOT NULL,
  user_id     VARCHAR(64) NOT NULL,
  project_id  VARCHAR(64) NOT NULL,
  created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_saved_user_project (user_id, project_id),
  CONSTRAINT fk_saved_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE,
  CONSTRAINT fk_saved_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Private feedback: visible only to the project owner and admins
CREATE TABLE IF NOT EXISTS recommendations (
  id          VARCHAR(64)  NOT NULL,
  project_id  VARCHAR(64)  NOT NULL,
  sender_id   VARCHAR(64)  NOT NULL,
  subject     VARCHAR(255) NOT NULL,
  content     TEXT         NOT NULL,
  category    ENUM('Improvement', 'Collaboration', 'Appreciation', 'Bug / Issue', 'Other') NOT NULL DEFAULT 'Other',
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_recs_project (project_id),
  CONSTRAINT fk_recs_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_recs_sender  FOREIGN KEY (sender_id)  REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id          VARCHAR(64)  NOT NULL,
  user_id     VARCHAR(64)  NOT NULL,
  title       VARCHAR(255) NOT NULL,
  message     TEXT         NOT NULL,
  type        ENUM('like', 'recommendation', 'moderation', 'announcement', 'system', 'comment', 'connection', 'share', 'visit', 'login') NOT NULL DEFAULT 'system',
  link        VARCHAR(500) NULL,
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_notifs_user_created (user_id, created_at),
  CONSTRAINT fk_notifs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reports (
  id           VARCHAR(64)  NOT NULL,
  project_id   VARCHAR(64)  NOT NULL,
  reporter_id  VARCHAR(64)  NOT NULL,
  reason       VARCHAR(255) NOT NULL,
  details      TEXT         NOT NULL,
  status       ENUM('pending', 'reviewed', 'dismissed', 'resolved') NOT NULL DEFAULT 'pending',
  created_at   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_reports_status (status),
  CONSTRAINT fk_reports_project  FOREIGN KEY (project_id)  REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id          VARCHAR(64)  NOT NULL,
  user_id     VARCHAR(64)  NULL,
  user_name   VARCHAR(150) NOT NULL,
  action      VARCHAR(500) NOT NULL,
  details     TEXT         NULL,
  ip_address  VARCHAR(64)  NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Advertisements created by the admin, shown at the bottom of the Explore page and dashboards.
--   type        image (picture banner), text (headline + message), card (picture + text), video
--   link_url    where a click goes: a page of this site ("/publish") or a full https:// address
--   placement   explore, dashboard or both
CREATE TABLE IF NOT EXISTS advertisements (
  id                VARCHAR(64)   NOT NULL,
  type              ENUM('image', 'text', 'card', 'video') NOT NULL,
  title             VARCHAR(150)  NOT NULL,
  body              TEXT          NULL,
  image_url         TEXT          NULL,
  video_url         TEXT          NULL,
  link_url          TEXT          NOT NULL,
  button_label      VARCHAR(40)   NULL,
  theme             VARCHAR(20)   NOT NULL DEFAULT 'red',
  placement         ENUM('explore', 'dashboard', 'both') NOT NULL DEFAULT 'both',
  display_seconds   INT           NOT NULL DEFAULT 6,
  is_active         TINYINT(1)    NOT NULL DEFAULT 1,
  starts_at         DATETIME(3)   NULL,
  ends_at           DATETIME(3)   NULL,
  sort_order        INT           NOT NULL DEFAULT 0,
  clicks            INT           NOT NULL DEFAULT 0,
  created_at        DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at        DATETIME(3)   NULL ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_ads_active (is_active, placement)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Connections between innovators. One row per pair: user_low / user_high are the two
-- user ids in sorted order (so A->B and B->A are the same row); requester_id sent it.
CREATE TABLE IF NOT EXISTS connections (
  id            VARCHAR(64)  NOT NULL,
  user_low      VARCHAR(64)  NOT NULL,
  user_high     VARCHAR(64)  NOT NULL,
  requester_id  VARCHAR(64)  NOT NULL,
  status        ENUM('pending', 'accepted') NOT NULL DEFAULT 'pending',
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  accepted_at   DATETIME(3)  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_connections_pair (user_low, user_high),
  KEY idx_connections_high (user_high),
  CONSTRAINT fk_connections_low  FOREIGN KEY (user_low)  REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_connections_high FOREIGN KEY (user_high) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Comments on innovations
CREATE TABLE IF NOT EXISTS comments (
  id          VARCHAR(64)  NOT NULL,
  project_id  VARCHAR(64)  NOT NULL,
  user_id     VARCHAR(64)  NOT NULL,
  body        TEXT         NOT NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_comments_project (project_id, created_at),
  CONSTRAINT fk_comments_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user    FOREIGN KEY (user_id)    REFERENCES users (id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Chat messages between connected innovators. seq orders messages and lets the page
-- ask for "anything newer than N". project_id is set when an innovation is sent.
-- Readable (not writable) by the participants' college and department logins and the admin.
CREATE TABLE IF NOT EXISTS messages (
  id            VARCHAR(64)  NOT NULL,
  seq           BIGINT       NOT NULL AUTO_INCREMENT,
  sender_id     VARCHAR(64)  NOT NULL,
  recipient_id  VARCHAR(64)  NOT NULL,
  body          TEXT         NOT NULL,
  project_id    VARCHAR(64)  NULL,
  created_at    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  read_at       DATETIME(3)  NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_messages_seq (seq),
  KEY idx_messages_pair (sender_id, recipient_id, seq),
  KEY idx_messages_recipient (recipient_id, read_at),
  CONSTRAINT fk_messages_sender    FOREIGN KEY (sender_id)    REFERENCES users (id)    ON DELETE CASCADE,
  CONSTRAINT fk_messages_recipient FOREIGN KEY (recipient_id) REFERENCES users (id)    ON DELETE CASCADE,
  CONSTRAINT fk_messages_project   FOREIGN KEY (project_id)   REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Devices (browsers, phones) that turned on notifications. A device belongs to whoever
-- signed in on it last; it is removed when they sign out or the browser drops it.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id             VARCHAR(64)  NOT NULL,
  user_id        VARCHAR(64)  NOT NULL,
  endpoint       TEXT         NOT NULL,
  endpoint_hash  CHAR(64)     NOT NULL,
  p256dh         VARCHAR(255) NOT NULL,
  auth           VARCHAR(255) NOT NULL,
  created_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at     DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_push_endpoint (endpoint_hash),
  KEY idx_push_user (user_id),
  CONSTRAINT fk_push_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Values the server makes for itself once and keeps, such as the push notification keys.
CREATE TABLE IF NOT EXISTS app_settings (
  name        VARCHAR(64)  NOT NULL,
  value       TEXT         NOT NULL,
  updated_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
