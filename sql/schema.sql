CREATE TABLE fields (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Student',
    field_id INT REFERENCES fields(id),
    career_goal VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE careers (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    field_id INT REFERENCES fields(id)
);

ALTER TABLE users
ADD COLUMN career_id INT REFERENCES careers(id);

CREATE TABLE skills (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(100)
);

CREATE TABLE career_skills (
    career_id INTEGER REFERENCES careers(id) ON DELETE CASCADE,
    skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
    importance VARCHAR(20) DEFAULT 'required',
    PRIMARY KEY (career_id, skill_id)
);

CREATE TABLE student_skills (
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    skill_id INT REFERENCES skills(id) ON DELETE CASCADE,
    level VARCHAR(30) DEFAULT 'beginner',
    PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE opportunities (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    organization VARCHAR(150),
    description TEXT,
    type VARCHAR(50),
    location VARCHAR(100),
    country VARCHAR(100),
    deadline DATE,
    url TEXT,
    career_id INT REFERENCES careers(id)
);

CREATE TABLE alumni (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    field_id INT REFERENCES fields(id),
    graduation_year INTEGER,
    current_role VARCHAR(50),
    organization VARCHAR(150),
    country VARCHAR(100),
    bio TEXT,
    linkedin TEXT,
    mentorship_available BOOLEAN NOT NULL DEFAULT TRUE,
    archived_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS alumni_user_id_unique_idx
    ON alumni(user_id);

CREATE TABLE alumni_careers (
    alumni_id INTEGER REFERENCES alumni(id) ON DELETE CASCADE,
    career_id INT REFERENCES careers(id) ON DELETE CASCADE,
    PRIMARY KEY (alumni_id, career_id)
);

CREATE TABLE mentorship_requests (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES users(id) ON DELETE CASCADE,
    alumni_id INT REFERENCES alumni(id) ON DELETE CASCADE,
    message TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    response_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 1. Learning Resources
CREATE TABLE IF NOT EXISTS learning_resources (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    resource_type VARCHAR(50) NOT NULL,
    url TEXT,
    career_id INT REFERENCES careers(id) ON DELETE SET NULL,
    skill_id INT REFERENCES skills(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Practical Projects
CREATE TABLE IF NOT EXISTS practical_projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    difficulty VARCHAR(30) DEFAULT 'Beginner',
    instructions TEXT,
    career_id INT REFERENCES careers(id) ON DELETE SET NULL,
    skill_id INT REFERENCES skills(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Student Learning Progress
CREATE TABLE IF NOT EXISTS student_learning_progress (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    resource_id INT REFERENCES learning_resources(id) ON DELETE CASCADE,
    project_id INT REFERENCES practical_projects(id) ON DELETE CASCADE,
    status VARCHAR(30) DEFAULT 'not_started'
        CHECK (status IN ('not_started', 'in_progress', 'completed')),
    evidence_url TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (
        (resource_id IS NOT NULL AND project_id IS NULL)
        OR
        (resource_id IS NULL AND project_id IS NOT NULL)
    )
);

CREATE TABLE IF NOT EXISTS student_experiences (
    id SERIAL PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(255) NOT NULL,

    organization VARCHAR(255) NOT NULL,

    experience_type VARCHAR(50) NOT NULL
        CHECK (
            experience_type IN (
                'internship',
                'research',
                'volunteering',
                'part_time',
                'employment',
                'other'
            )
        ),

    location VARCHAR(255),

    description TEXT,

    skills_gained TEXT,

    start_date DATE NOT NULL,

    end_date DATE,

    status VARCHAR(30) NOT NULL DEFAULT 'in_progress'
        CHECK (
            status IN (
                'in_progress',
                'completed'
            )
        ),

    evidence_url TEXT,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (end_date IS NULL OR end_date >= start_date)
);