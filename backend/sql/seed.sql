INSERT INTO fields (name, description) VALUES (
    'Biology',  'Biology is the scientific study of life and living organisms, encompassing various sub-disciplines such as genetics, ecology, and physiology. It explores the structure, function, growth, evolution, and distribution of living organisms, providing insights into the natural world and the processes that sustain life.'
),
(
    'Environmental Science', 'Environmental science is an interdisciplinary field that examines the interactions between humans and the environment, focusing on understanding and addressing environmental issues such as pollution, climate change, and resource management. It integrates knowledge from biology, chemistry, geology, and social sciences to promote sustainable practices and protect ecosystems.'
),
(
    'Agronomy', 'Agronomy is the science and practice of crop production and soil management, aiming to optimize agricultural productivity while ensuring environmental sustainability. It involves the study of plant genetics, soil fertility, pest management, and agricultural technologies to enhance food security and support sustainable farming practices.'
),
(
    'Food Science', 'Food science is the study of the physical, biological, and chemical properties of food, as well as the processes involved in its production, preservation, and safety. It encompasses areas such as food chemistry, microbiology, nutrition, and food engineering, with the goal of improving food quality, safety, and sustainability for consumers.'
),
(
    'Biochemistry', 'Biochemistry is the branch of science that explores the chemical processes and substances that occur within living organisms. It focuses on understanding the molecular mechanisms underlying biological functions, including metabolism, enzyme activity, and genetic expression. Biochemistry plays a crucial role in advancing medical research, biotechnology, and our overall understanding of life at the molecular level.'
);

INSERT INTO careers (title, description, field_id) VALUES
('Data Analyst',
 'Analyzes data to support research and decision-making.',
 1),

('Research Scientist',
 'Conducts scientific research and analyzes experimental results.',
 1),

('Environmental Consultant',
 'Provides scientific advice on environmental problems and sustainability.',
 2),

('Agronomist',
 'Applies scientific knowledge to improve agricultural production.',
 3),

('Food Safety Specialist',
 'Ensures food products meet safety and quality standards.',
 4);

 INSERT INTO skills (name, category) VALUES
('Data Analysis', 'Digital'),
('Excel', 'Digital'),
('SQL', 'Digital'),
('Python', 'Programming'),
('Statistics', 'Analytical'),
('Research', 'Scientific'),
('Laboratory Techniques', 'Scientific'),
('GIS', 'Digital'),
('Communication', 'Soft Skill'),
('Problem Solving', 'Soft Skill');

INSERT INTO career_skills (career_id, skill_id, importance) VALUES
-- Data Analyst
(1, 1, 'required'),
(1, 2, 'required'),
(1, 3, 'required'),
(1, 4, 'required'),
(1, 5, 'required'),

-- Research Scientist
(2, 5, 'required'),
(2, 6, 'required'),
(2, 7, 'required'),
(2, 9, 'required'),

-- Environmental Consultant
(3, 6, 'required'),
(3, 8, 'required'),
(3, 9, 'required'),
(3, 10, 'required'),

-- Agronomist
(4, 6, 'required'),
(4, 7, 'required'),
(4, 8, 'required'),

-- Food Safety Specialist
(5, 6, 'required'),
(5, 7, 'required'),
(5, 9, 'required');

INSERT INTO opportunities
(title, organization, description, type, location, country, deadline, url, career_id)
VALUES
(
    'Data Analysis Internship',
    'Tech Solutions Uganda',
    'Internship focused on data analysis and reporting.',
    'Internship',
    'Kampala',
    'Uganda',
    '2026-10-30',
    'https://example.com/data-internship',
    1
),
(
    'Research Assistant Opportunity',
    'University Research Lab',
    'Assist with biological research and laboratory activities.',
    'Research',
    'Algiers',
    'Algeria',
    '2026-11-15',
    'https://example.com/research',
    2
),
(
    'Environmental Project Volunteer',
    'Green Earth Initiative',
    'Volunteer opportunity working on environmental projects.',
    'Volunteering',
    'Algiers',
    'Algeria',
    '2026-12-01',
    'https://example.com/environment',
    3
),
(
    'Junior Data Analyst Course',
    'Digital Skills Academy',
    'Practical training in Excel, SQL and data analysis.',
    'Course',
    'Online',
    'International',
    '2026-12-20',
    'https://example.com/data-course',
    1
);

// ALUMNI

INSERT INTO alumni
(name, field_id, graduation_year, current_role, organization, country, bio, linkedin)
VALUES
('Sarah Nakato', 1, 2023, 'Data Analyst', 'Tech Uganda', 'Uganda',
 'Works in data analysis and business intelligence.',
 'https://linkedin.com'),

('Daniel Okello', 2, 2022, 'Environmental Consultant', 'Green Solutions', 'Uganda',
 'Works on environmental assessment and sustainability projects.',
 'https://linkedin.com'),

('James Ouma', 1, 2021, 'Research Scientist', 'University Research Lab', 'Algeria',
 'Researches biological and laboratory applications.',
 'https://linkedin.com');

/// connect to careers

INSERT INTO alumni_careers (alumni_id, career_id)
VALUES
(1, 1),
(2, 3),
(3, 2);

// mentership request

-- INSERT INTO mentorship_requests
-- (student_id, alumni_id, message)
-- VALUES
-- ($1, $2, $3);

INSERT INTO learning_resources
(title, description, resource_type, url, career_id, skill_id)

SELECT v.title, v.description, v.resource_type,
       v.url, v.career_id, v.skill_id
FROM (VALUES

-- DATA ANALYST (Career 1)
('Excel Training',
 'Learn spreadsheet formulas, data cleaning, charts and pivot tables.',
 'Course', 'https://support.microsoft.com/en-us/excel', 1, 2),

('SQLBolt Interactive Lessons',
 'Learn SQL queries, filtering, joins and database operations.',
 'Tutorial', 'https://sqlbolt.com/', 1, 3),

('Python for Data Analysis',
 'Learn Python programming and data analysis using practical examples.',
 'Course', 'https://www.kaggle.com/learn/python', 1, 4),

-- RESEARCH SCIENTIST (Career 2)
('Introduction to Statistics',
 'Study descriptive statistics, probability and statistical inference.',
 'Course', 'https://www.openintro.org/book/os/', 2, 5),

('Python Official Tutorial',
 'Learn Python fundamentals for scientific computing and research.',
 'Documentation', 'https://docs.python.org/3/tutorial/', 2, 4),

('WHO Laboratory Biosafety Manual',
 'Understand laboratory safety principles and good laboratory practices.',
 'Guideline', 'https://www.who.int/publications/i/item/9789240011311', 2, 7),

-- ENVIRONMENTAL CONSULTANT (Career 3)
('QGIS Training Manual',
 'Learn geographic information systems and spatial data analysis.',
 'Course', 'https://docs.qgis.org/latest/en/docs/training_manual/', 3, 8),

('UNEP Environmental Resources',
 'Explore environmental research, assessments and sustainability resources.',
 'Documentation', 'https://www.unep.org/resources', 3, 6),

('Introduction to Statistics',
 'Develop statistical skills for environmental data interpretation.',
 'Course', 'https://www.openintro.org/book/os/', 3, 5),

-- AGRONOMIST (Career 4)
('FAO E-Learning Academy',
 'Explore agricultural production, food systems and sustainable farming courses.',
 'Course', 'https://elearning.fao.org/', 4, 6),

('QGIS Training Manual',
 'Learn how to map agricultural land and analyse geographical information.',
 'Course', 'https://docs.qgis.org/latest/en/docs/training_manual/', 4, 8),

('Excel Training',
 'Learn to organize agricultural data and build useful spreadsheets.',
 'Course', 'https://support.microsoft.com/en-us/excel', 4, 2),

-- FOOD SAFETY SPECIALIST (Career 5)
('WHO Food Safety',
 'Understand foodborne diseases, food hygiene and food safety principles.',
 'Guideline', 'https://www.who.int/health-topics/food-safety', 5, 7),

('Codex Alimentarius',
 'Explore international food standards and food safety guidelines.',
 'Documentation', 'https://www.fao.org/fao-who-codexalimentarius/en/', 5, 6),

('Excel Training',
 'Learn to organize inspection records and analyse food safety data.',
 'Course', 'https://support.microsoft.com/en-us/excel', 5, 2)

) AS v(title, description, resource_type, url, career_id, skill_id)

WHERE NOT EXISTS (
    SELECT 1
    FROM learning_resources lr
    WHERE lr.title = v.title
      AND lr.career_id = v.career_id
);

INSERT INTO practical_projects
(title, description, difficulty, instructions, career_id, skill_id)

SELECT v.title, v.description, v.difficulty,
       v.instructions, v.career_id, v.skill_id
FROM (VALUES

-- DATA ANALYST
('Sales Data Analysis',
 'Analyse a sales dataset and identify important business trends.',
 'Beginner',
 'Obtain a sample sales dataset. Clean the data, calculate total sales, identify top products and present your findings using charts.',
 1, 1),

('Customer Database Analysis',
 'Use SQL to investigate customer purchasing behaviour.',
 'Intermediate',
 'Create or obtain a customer database. Write SQL queries using SELECT, WHERE, GROUP BY and JOIN to answer business questions.',
 1, 3),

-- RESEARCH SCIENTIST
('Scientific Data Analysis',
 'Analyse a sample scientific dataset and interpret the results.',
 'Intermediate',
 'Find a suitable scientific dataset. Calculate descriptive statistics, create visualizations and write a short interpretation of the findings.',
 2, 5),

('Laboratory Research Report',
 'Prepare a structured report based on a simulated laboratory experiment.',
 'Beginner',
 'Choose a suitable experiment, document its methodology, organize observations and produce a scientific report.',
 2, 7),

-- ENVIRONMENTAL CONSULTANT
('Environmental Mapping Project',
 'Create a geographical map showing an environmental issue.',
 'Intermediate',
 'Use QGIS to obtain geographical data, create thematic maps and explain the environmental patterns you identify.',
 3, 8),

('Environmental Impact Study',
 'Investigate the potential environmental impact of a development project.',
 'Advanced',
 'Choose a proposed development, identify environmental risks, collect relevant information and prepare an impact assessment report.',
 3, 6),

-- AGRONOMIST
('Agricultural Land Mapping',
 'Map agricultural land and analyse its characteristics.',
 'Intermediate',
 'Use QGIS to map a selected agricultural area and identify land-use patterns and potential agricultural zones.',
 4, 8),

('Crop Production Analysis',
 'Analyse crop production data and identify productivity trends.',
 'Beginner',
 'Use Excel to organize crop production data, calculate average yields and compare productivity across different periods.',
 4, 2),

-- FOOD SAFETY SPECIALIST
('Food Safety Inspection Report',
 'Develop a food safety inspection report for a simulated food business.',
 'Beginner',
 'Create an inspection checklist, identify potential hygiene risks and document recommendations for improvement.',
 5, 7),

('Food Quality Data Analysis',
 'Analyse food quality records and identify possible safety concerns.',
 'Intermediate',
 'Organize sample quality inspection data, calculate relevant statistics and present your findings in a report.',
 5, 5)

) AS v(title, description, difficulty, instructions, career_id, skill_id)

WHERE NOT EXISTS (
    SELECT 1
    FROM practical_projects pp
    WHERE pp.title = v.title
      AND pp.career_id = v.career_id
);