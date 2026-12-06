import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activityLogs,
  adminUsers,
  notifications,
  projectCategories,
  projectLikes,
  projectRecommendations,
  projects,
  projectTeamMembers,
  projectTechnologies,
  technologies,
  userProfiles,
  users,
} from './schema.ts';
import { slugify } from '../utils/validation.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Database seeding failed:', err);
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingCats = await db.select({ value: count() }).from(projectCategories);
  if ((existingCats[0]?.value || 0) > 0) {
    return;
  }

  // 1. Seed 4 primary categories
  const categoryData = [
    {
      name: 'Hardware',
      slug: 'hardware',
      description: 'Physical prototypes, robotics, PCB designs, mechanical and renewable energy builds.',
    },
    {
      name: 'Software',
      slug: 'software',
      description: 'Web platforms, developer tools, AI/ML models, mobile applications, and algorithms.',
    },
    {
      name: 'Internet of Things (IoT)',
      slug: 'iot',
      description: 'Connected sensor networks, edge telemetry, smart campus systems, and embedded cloud pipelines.',
    },
    {
      name: 'Hardware + Software',
      slug: 'hardware-software',
      description: 'Integrated cyber-physical systems combining custom electronics with intelligent software.',
    },
  ];

  const insertedCats = await db
    .insert(projectCategories)
    .values(categoryData)
    .onConflictDoNothing()
    .returning();

  const catMap = new Map<string, number>();
  for (const cat of insertedCats) {
    catMap.set(cat.slug, cat.id);
  }
  if (catMap.size === 0) {
    const allCats = await db.select().from(projectCategories);
    for (const c of allCats) catMap.set(c.slug, c.id);
  }

  const existingUsers = await db.select({ value: count() }).from(users);
  if ((existingUsers[0]?.value || 0) > 0) {
    return;
  }

  // 2. Seed authentic student & admin accounts
  const adminHash = await bcrypt.hash('AdminCampus2026', 10);
  const studentHash = await bcrypt.hash('Campus2026', 10);

  const seedUsers = [
    {
      uid: 'seed-admin-01',
      email: 'admin@simplycampus.edu',
      passwordHash: adminHash,
      role: 'admin',
      emailVerified: true,
      fullName: 'Dr. Kavitha Raman',
      collegeName: 'Simply Campus Innovation Council',
      rollNumber: 'SC-ADMIN-01',
      department: 'Innovation & Incubation',
      mobileNumber: '+91 98450 11220',
      bio: 'Platform moderator and campus innovation coordinator supporting student builders across India.',
      linkedinUrl: 'https://linkedin.com',
      githubUrl: 'https://github.com',
      portfolioUrl: 'https://sakith-harvan-technologies.vercel.app',
      showEmail: false,
      showMobile: false,
      showRollNumber: false,
    },
    {
      uid: 'seed-student-01',
      email: 'aarav.sharma@iitb.ac.in',
      passwordHash: studentHash,
      role: 'student',
      emailVerified: true,
      fullName: 'Aarav Sharma',
      collegeName: 'IIT Bombay',
      rollNumber: '22B030014',
      department: 'Electrical Engineering',
      mobileNumber: '+91 98201 45120',
      bio: 'Embedded systems & low-power LoRaWAN researcher building precision agriculture hardware.',
      linkedinUrl: 'https://linkedin.com/in/aarav-sharma-ee',
      githubUrl: 'https://github.com/aarav-embedded',
      portfolioUrl: 'https://aaravsharma.dev',
      showEmail: true,
      showMobile: false,
      showRollNumber: true,
    },
    {
      uid: 'seed-student-02',
      email: 'meera.nair@nitt.edu',
      passwordHash: studentHash,
      role: 'student',
      emailVerified: true,
      fullName: 'Meera Nair',
      collegeName: 'NIT Tiruchirappalli',
      rollNumber: '106122048',
      department: 'Computer Science and Engineering',
      mobileNumber: '+91 94432 88109',
      bio: 'Full-stack systems engineer focusing on accessible regional language learning tools and compilers.',
      linkedinUrl: 'https://linkedin.com/in/meera-nair-cs',
      githubUrl: 'https://github.com/meera-codes',
      portfolioUrl: 'https://meeranair.in',
      showEmail: true,
      showMobile: false,
      showRollNumber: true,
    },
    {
      uid: 'seed-student-03',
      email: 'rohan.deshmukh@rvce.edu.in',
      passwordHash: studentHash,
      role: 'student',
      emailVerified: true,
      fullName: 'Rohan Deshmukh',
      collegeName: 'RV College of Engineering',
      rollNumber: '1RV22EC089',
      department: 'Electronics and Communication',
      mobileNumber: '+91 99001 77432',
      bio: 'Robotics and autonomous drone avionics builder. Open-source hardware enthusiast.',
      linkedinUrl: 'https://linkedin.com/in/rohan-deshmukh-ec',
      githubUrl: 'https://github.com/rohan-avionics',
      portfolioUrl: '',
      showEmail: false,
      showMobile: false,
      showRollNumber: true,
    },
    {
      uid: 'seed-student-04',
      email: 'diya.venkatesh@vit.ac.in',
      passwordHash: studentHash,
      role: 'student',
      emailVerified: true,
      fullName: 'Diya Venkatesh',
      collegeName: 'VIT Vellore',
      rollNumber: '22BCE0412',
      department: 'Computer Science and Engineering',
      mobileNumber: '+91 97901 66214',
      bio: 'Designing clinical triage software and sustainable campus transit routing systems.',
      linkedinUrl: 'https://linkedin.com/in/diya-venkatesh',
      githubUrl: 'https://github.com/diyavenkatesh',
      portfolioUrl: 'https://diyav.tech',
      showEmail: true,
      showMobile: false,
      showRollNumber: false,
    },
  ];

  const createdUsers: Record<string, number> = {};
  for (const u of seedUsers) {
    const [inserted] = await db
      .insert(users)
      .values({
        uid: u.uid,
        email: u.email,
        passwordHash: u.passwordHash,
        role: u.role,
        status: 'active',
        emailVerified: u.emailVerified,
        authProvider: 'email',
      })
      .returning();

    createdUsers[u.email] = inserted.id;

    await db.insert(userProfiles).values({
      userId: inserted.id,
      fullName: u.fullName,
      collegeName: u.collegeName,
      rollNumber: u.rollNumber,
      department: u.department,
      mobileNumber: u.mobileNumber,
      bio: u.bio,
      linkedinUrl: u.linkedinUrl,
      githubUrl: u.githubUrl,
      portfolioUrl: u.portfolioUrl,
      showEmail: u.showEmail,
      showMobile: u.showMobile,
      showRollNumber: u.showRollNumber,
    });

    if (u.role === 'admin') {
      await db.insert(adminUsers).values({
        userId: inserted.id,
        permissionLevel: 'super_admin',
      });
    }
  }

  // 3. Seed realistic student innovation projects
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000);

  const seedProjects = [
    {
      authorEmail: 'aarav.sharma@iitb.ac.in',
      categorySlug: 'iot',
      title: 'KrishiPulse LoRaWAN Soil & Microclimate Mesh',
      shortDescription:
        'Solar-powered LoRaWAN sensor nodes measuring root-zone moisture, NPK conductivity, and canopy humidity across 4-hectare campus test plots.',
      detailedDescription:
        'KrishiPulse replaces expensive cellular telemetry modules with ultra-low-power STM32 + SX1276 LoRa nodes that transmit soil moisture, salinity, and ambient microclimate readings over 6 km to a single campus gateway. A Python analytics engine forecasts irrigation windows 48 hours ahead.',
      problemStatement:
        'Smallholder farms and agricultural research plots lose up to 35% of irrigation water due to uniform watering schedules and lack of affordable multi-depth telemetry.',
      proposedSolution:
        'Deploy custom 4-layer weatherproof sensor nodes with solar trickle charging and an open MQTT/PostgreSQL pipeline for zone-level drip valve actuation.',
      mainFeatures:
        '6 km LoRa range; 14-day battery autonomy without sun; Automated anomaly alerts; Real-time moisture heatmap.',
      realWorldUseCases:
        'Campus botanical research beds, rural cooperative farms, greenhouse climate automation.',
      targetAudience: 'Agricultural researchers, agronomy departments, cooperative farming societies.',
      futureImprovements: 'Add capacitive leaf-wetness sensing and offline SMS gateway alerts.',
      howItWorks:
        'Nodes wake every 15 minutes from deep sleep, sample RS485 soil probes, pack a 16-byte binary payload, and transmit to the gateway running ChirpStack and FastAPI.',
      installationInstructions:
        '1. Flash firmware via ST-Link using PlatformIO.\n2. Configure LoRaWAN DevEUI in config.h.\n3. Run docker compose up on the Raspberry Pi gateway.',
      setupRequirements: 'STM32CubeIDE or PlatformIO, Python 3.11+, Raspberry Pi 4 with RAK2287 concentrator.',
      usageSteps:
        '1. Insert probe 20cm into soil.\n2. Power on solar switch.\n3. Verify packet arrival in the web dashboard.',
      programmingLanguages: 'C++, Python, TypeScript',
      frameworks: 'FastAPI, React, PlatformIO',
      libraries: 'RadioLib, SQLAlchemy, Matplotlib',
      tools: 'KiCad 8, Docker, Mosquitto MQTT',
      hardwareComponents: 'STM32WL55, SX1276, RS485 Soil NPK Probe, 5V 2W Solar Panel, LiFePO4 18650',
      softwareRequirements: 'Linux gateway OS, PostgreSQL 16, Node.js 20',
      githubUrl: 'https://github.com/aarav-embedded/krishipulse-lorawan',
      deployedUrl: 'https://krishipulse-demo.vercel.app',
      documentationUrl: 'https://github.com/aarav-embedded/krishipulse-lorawan/wiki',
      demoVideoUrl: '',
      projectType: 'team',
      teamMemberCount: 3,
      teamLeaderName: 'Aarav Sharma',
      teamLeaderRollNumber: '22B030014',
      teamLeaderDepartment: 'Electrical Engineering',
      isFeatured: true,
      publishedAt: daysAgo(4),
      techTags: ['Python', 'C++', 'LoRaWAN', 'STM32', 'PostgreSQL', 'React'],
      teamMembers: [
        { name: 'Aarav Sharma', rollNumber: '22B030014', department: 'Electrical Engineering', email: 'aarav.sharma@iitb.ac.in', role: 'leader' },
        { name: 'Rohan Deshmukh', rollNumber: '1RV22EC089', department: 'Electronics and Communication', email: 'rohan.deshmukh@rvce.edu.in', role: 'member' },
        { name: 'Siddharth Kulkarni', rollNumber: '22B030041', department: 'Mechanical Engineering', email: '', role: 'member' },
      ],
      likedByEmails: ['meera.nair@nitt.edu', 'rohan.deshmukh@rvce.edu.in', 'diya.venkatesh@vit.ac.in', 'admin@simplycampus.edu'],
    },
    {
      authorEmail: 'meera.nair@nitt.edu',
      categorySlug: 'software',
      title: 'BhashaBridge Peer Lecture Note Compiler',
      shortDescription:
        'Offline-first collaborative lecture note workbench translating technical engineering glossaries across English, Tamil, Hindi, and Kannada.',
      detailedDescription:
        'BhashaBridge helps first-year engineering students bridge language barriers in technical coursework by pairing structured markdown lecture notes with community-verified bilingual engineering glossaries and LaTeX equation rendering.',
      problemStatement:
        'Students transitioning from regional-medium schools into engineering programs struggle with rapid English-only technical terminology in core lectures.',
      proposedSolution:
        'A lightweight CRDT-backed web editor with instant side-by-side terminology lookup and exportable printable study packets.',
      mainFeatures:
        'Offline IndexedDB sync; Verified department glossaries; LaTeX math block support; PDF booklet export.',
      realWorldUseCases:
        'First-year engineering study groups, campus peer-tutoring cells, departmental open courseware.',
      targetAudience: 'Undergraduate engineering students and campus teaching assistants.',
      futureImprovements: 'Audio pronunciation clips contributed by senior student mentors.',
      howItWorks:
        'Notes are stored as Yjs CRDT documents locally and synchronized over WebSockets when campus Wi-Fi is available.',
      installationInstructions: '1. Clone repository.\n2. Run npm install.\n3. Execute npm run dev.',
      setupRequirements: 'Node.js 20+, PostgreSQL 15+.',
      usageSteps: '1. Create a subject notebook.\n2. Highlight any technical term for bilingual context.\n3. Export revision sheet as PDF.',
      programmingLanguages: 'TypeScript, SQL',
      frameworks: 'React, Express, Tailwind CSS',
      libraries: 'Yjs, KaTeX, Drizzle ORM',
      tools: 'Vite, Vitest, Docker',
      hardwareComponents: '',
      softwareRequirements: 'Modern Chromium or Firefox browser',
      githubUrl: 'https://github.com/meera-codes/bhashabridge',
      deployedUrl: 'https://bhashabridge.vercel.app',
      documentationUrl: '',
      demoVideoUrl: '',
      projectType: 'team',
      teamMemberCount: 2,
      teamLeaderName: 'Meera Nair',
      teamLeaderRollNumber: '106122048',
      teamLeaderDepartment: 'Computer Science and Engineering',
      isFeatured: true,
      publishedAt: daysAgo(2),
      techTags: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
      teamMembers: [
        { name: 'Meera Nair', rollNumber: '106122048', department: 'Computer Science and Engineering', email: 'meera.nair@nitt.edu', role: 'leader' },
        { name: 'Diya Venkatesh', rollNumber: '22BCE0412', department: 'Computer Science and Engineering', email: 'diya.venkatesh@vit.ac.in', role: 'member' },
      ],
      likedByEmails: ['aarav.sharma@iitb.ac.in', 'rohan.deshmukh@rvce.edu.in', 'diya.venkatesh@vit.ac.in'],
    },
    {
      authorEmail: 'rohan.deshmukh@rvce.edu.in',
      categorySlug: 'hardware-software',
      title: 'AeroAid Autonomous Campus AED Delivery Quadrotor',
      shortDescription:
        'Precision RTK-GPS autonomous rover-quadrotor hybrid engineered to dispatch lightweight first-aid kits across sprawling university campuses.',
      detailedDescription:
        'AeroAid pairs a custom carbon-fiber quadrotor frame with an onboard Raspberry Pi companion computer running ArduPilot MAVLink telemetry and ArUco visual marker precision landing for safe campus emergency payload drops.',
      problemStatement:
        'Large residential university campuses face 8-12 minute delays for first-aid or defibrillator delivery through pedestrian and traffic bottlenecks.',
      proposedSolution:
        'Automated rooftop-to-quadrant flight corridors with obstacle avoidance LiDAR and dual redundant telemetry.',
      mainFeatures:
        'Centimeter-level ArUco pad landing; Real-time MAVLink flight console; Servo payload latch with PIN unlock.',
      realWorldUseCases: 'Campus security emergency response, remote athletic field medical support.',
      targetAudience: 'Campus medical centers, student robotics clubs, emergency logistics teams.',
      futureImprovements: 'Weather-sealed brushless motor shrouds for monsoon operations.',
      howItWorks:
        'Dispatch operator selects a verified campus landing zone; companion computer computes safe altitude corridor and streams telemetry.',
      installationInstructions: '1. Flash ArduCopter 4.5 to Pixhawk 6C.\n2. Run companion Python MAVLink service.',
      setupRequirements: 'Pixhawk 6C, Raspberry Pi Zero 2W, 915MHz telemetry radio.',
      usageSteps: '1. Perform pre-flight battery check.\n2. Select landing pad.\n3. Confirm autonomous launch.',
      programmingLanguages: 'Python, C++',
      frameworks: 'ArduPilot, ROS 2',
      libraries: 'OpenCV, DroneKit, PyMAVLink',
      tools: 'SolidWorks, Mission Planner, KiCad',
      hardwareComponents: 'Pixhawk 6C, T-Motor 2216, TFmini-S LiDAR, Raspberry Pi Zero 2W, 4S LiPo',
      softwareRequirements: 'Ubuntu 22.04 ROS 2 Humble',
      githubUrl: 'https://github.com/rohan-avionics/aeroaid-uav',
      deployedUrl: '',
      documentationUrl: 'https://github.com/rohan-avionics/aeroaid-uav/blob/main/FLIGHT_MANUAL.md',
      demoVideoUrl: '',
      projectType: 'team',
      teamMemberCount: 4,
      teamLeaderName: 'Rohan Deshmukh',
      teamLeaderRollNumber: '1RV22EC089',
      teamLeaderDepartment: 'Electronics and Communication',
      isFeatured: true,
      publishedAt: daysAgo(7),
      techTags: ['Python', 'ROS 2', 'OpenCV', 'C++', 'ArduPilot'],
      teamMembers: [
        { name: 'Rohan Deshmukh', rollNumber: '1RV22EC089', department: 'Electronics and Communication', email: 'rohan.deshmukh@rvce.edu.in', role: 'leader' },
        { name: 'Pranav Joshi', rollNumber: '1RV22ME034', department: 'Mechanical Engineering', email: '', role: 'member' },
        { name: 'Neha Rao', rollNumber: '1RV22CS112', department: 'Computer Science and Engineering', email: '', role: 'member' },
        { name: 'Vikram Shetty', rollNumber: '1RV22EE019', department: 'Electrical Engineering', email: '', role: 'member' },
      ],
      likedByEmails: ['aarav.sharma@iitb.ac.in', 'meera.nair@nitt.edu', 'diya.venkatesh@vit.ac.in', 'admin@simplycampus.edu'],
    },
    {
      authorEmail: 'diya.venkatesh@vit.ac.in',
      categorySlug: 'software',
      title: 'HostelWatt Smart Meter Anomaly & Split-Bill Tracker',
      shortDescription:
        'Non-intrusive appliance disaggregation analytics helping hostel blocks spot phantom AC loads and track monthly energy savings.',
      detailedDescription:
        'HostelWatt ingests 1-minute smart meter CSV and MQTT streams from hostel wings, runs Python time-series change-point detection, and highlights idle chiller or water-heater faults to campus maintenance teams.',
      problemStatement:
        'University hostels often discover faulty water heaters or continuous AC runs only when monthly electricity bills spike.',
      proposedSolution:
        'Automated baseline modeling per wing with instant threshold alerts and clear weekly energy audit digests.',
      mainFeatures:
        'Phantom load detector; Wing-by-wing efficiency leaderboard; Exportable maintenance work orders.',
      realWorldUseCases: 'Campus sustainability offices, student hostel councils, lab power audits.',
      targetAudience: 'Campus estate engineers and student green-campus committees.',
      futureImprovements: 'Direct integration with campus solar inverter APIs.',
      howItWorks:
        'Ingests power factor, current, and voltage samples; compares against rolling 14-day baselines using seasonal decomposition.',
      installationInstructions: '1. Install Python dependencies.\n2. Seed meter calibration JSON.\n3. Launch Express API & React UI.',
      setupRequirements: 'Python 3.10+, Node.js 20, PostgreSQL.',
      usageSteps: '1. Select hostel block.\n2. Inspect overnight baseline alerts.\n3. Assign maintenance ticket.',
      programmingLanguages: 'Python, TypeScript',
      frameworks: 'React, FastAPI',
      libraries: 'Pandas, NumPy, Scikit-learn',
      tools: 'Docker, GitHub Actions',
      hardwareComponents: '',
      softwareRequirements: 'Python 3.10+, Node 20+',
      githubUrl: 'https://github.com/diyavenkatesh/hostelwatt',
      deployedUrl: 'https://hostelwatt.vercel.app',
      documentationUrl: '',
      demoVideoUrl: '',
      projectType: 'individual',
      teamMemberCount: 1,
      teamLeaderName: '',
      teamLeaderRollNumber: '',
      teamLeaderDepartment: '',
      isFeatured: false,
      publishedAt: daysAgo(1),
      techTags: ['Python', 'TypeScript', 'React', 'FastAPI'],
      teamMembers: [],
      likedByEmails: ['aarav.sharma@iitb.ac.in', 'meera.nair@nitt.edu'],
    },
    {
      authorEmail: 'aarav.sharma@iitb.ac.in',
      categorySlug: 'hardware',
      title: 'VayuGrid Vertical-Axis Savonius Micro-Turbine',
      shortDescription:
        '3D-printed recycled PETG helical Savonius wind turbine designed for turbulent campus hostel rooftops and streetlight charging.',
      detailedDescription:
        'VayuGrid captures multi-directional urban wind gusts around hostel parapets using a twisted 2-stage Savonius rotor coupled to a custom axial-flux permanent magnet alternator and MPPT buck-boost charger.',
      problemStatement:
        'Horizontal-axis wind turbines fail in gusty urban rooftop environments where wind direction shifts constantly.',
      proposedSolution:
        'A low cut-in-speed (2.4 m/s) helical Savonius blade profile fabricated from recycled filament with an MPPT LiFePO4 charge controller.',
      mainFeatures:
        '2.4 m/s low cut-in wind speed; Modular PETG interlocking blades; 24V MPPT battery charging.',
      realWorldUseCases: 'Walkway LED lighting, emergency phone charging kiosks, weather station power.',
      targetAudience: 'Campus sustainability labs and mechanical engineering students.',
      futureImprovements: 'Aluminum hub reinforcement for coastal cyclone resilience.',
      howItWorks:
        'Helical scoops reduce torque ripple and spin a 12-pole axial-flux stator feeding a synchronous rectifier.',
      installationInstructions: '1. Print 6 rotor segments in PETG.\n2. Wind 9 stator coils (20 AWG).\n3. Assemble mast bearings.',
      setupRequirements: '3D Printer (250x250mm bed), bench power supply for MPPT calibration.',
      usageSteps: '1. Bolt flange to rooftop parapet.\n2. Connect 24V battery bank.\n3. Monitor voltage on integrated OLED.',
      programmingLanguages: 'C',
      frameworks: 'AVR-GCC',
      libraries: '',
      tools: 'Fusion 360, ANSYS Fluent, PrusaSlicer',
      hardwareComponents: 'N52 Neodymium Magnets, 608ZZ Ceramic Bearings, ATtiny85 MPPT Controller, Recycled PETG',
      softwareRequirements: 'ANSYS Student (for CFD validation)',
      githubUrl: 'https://github.com/aarav-embedded/vayugrid-turbine',
      deployedUrl: '',
      documentationUrl: 'https://github.com/aarav-embedded/vayugrid-turbine/blob/main/CAD_BOM.pdf',
      demoVideoUrl: '',
      projectType: 'individual',
      teamMemberCount: 1,
      teamLeaderName: '',
      teamLeaderRollNumber: '',
      teamLeaderDepartment: '',
      isFeatured: false,
      publishedAt: daysAgo(10),
      techTags: ['C', 'CAD', 'Renewable Energy', 'PCB Design'],
      teamMembers: [],
      likedByEmails: ['rohan.deshmukh@rvce.edu.in'],
    },
    {
      authorEmail: 'meera.nair@nitt.edu',
      categorySlug: 'iot',
      title: 'AquaGuard Campus Potable Water Turbidity Sentinel',
      shortDescription:
        'Inline ESP32 optical turbidity, TDS, and pH telemetry node alerting hostel water committees before tank contamination spreads.',
      detailedDescription:
        'AquaGuard sits inline on overhead hostel tank outlets and samples optical backscatter turbidity, TDS, and temperature every 5 minutes using Python anomaly scoring over MQTT.',
      problemStatement:
        'Monsoon sediment intrusion and aging plumbing occasionally degrade hostel drinking water quality between manual weekly tests.',
      proposedSolution:
        'Continuous low-cost optical sensing with instant dashboard alerts and automated solenoid flush triggers.',
      mainFeatures:
        'Optical turbidity calibration curve; Real-time MQTT telemetry; Automated tank flush valve control.',
      realWorldUseCases: 'University hostels, rural school water tanks, community RO plants.',
      targetAudience: 'Campus facility teams and student welfare councils.',
      futureImprovements: 'Free-chlorine amperometric probe add-on.',
      howItWorks:
        'ESP32 reads ADC channels from isolated analog front-end boards and publishes JSON packets over TLS MQTT.',
      installationInstructions: '1. Mount PVC tee manifold.\n2. Flash MicroPython script.\n3. Configure Wi-Fi credentials.',
      setupRequirements: 'ESP32 DevKit, Python 3.11+, MQTT Broker.',
      usageSteps: '1. Calibrate with distilled water.\n2. Clamp inline sensor.\n3. View live NTU readings.',
      programmingLanguages: 'Python, C++',
      frameworks: 'MicroPython, Flask',
      libraries: 'Paho-MQTT, NumPy',
      tools: 'KiCad, Fusion 360',
      hardwareComponents: 'ESP32-S3, Gravity Turbidity Sensor, TDS Probe, DS18B20 Waterproof Temp Probe',
      softwareRequirements: 'MicroPython 1.22, Mosquitto',
      githubUrl: 'https://github.com/meera-codes/aquaguard-iot',
      deployedUrl: 'https://aquaguard-campus.vercel.app',
      documentationUrl: '',
      demoVideoUrl: '',
      projectType: 'team',
      teamMemberCount: 3,
      teamLeaderName: 'Meera Nair',
      teamLeaderRollNumber: '106122048',
      teamLeaderDepartment: 'Computer Science and Engineering',
      isFeatured: false,
      publishedAt: daysAgo(3),
      techTags: ['Python', 'ESP32', 'MQTT', 'IoT'],
      teamMembers: [
        { name: 'Meera Nair', rollNumber: '106122048', department: 'Computer Science and Engineering', email: 'meera.nair@nitt.edu', role: 'leader' },
        { name: 'Karthik Subramanian', rollNumber: '107122015', department: 'Chemical Engineering', email: '', role: 'member' },
        { name: 'Anjali Menon', rollNumber: '108122063', department: 'Instrumentation and Control', email: '', role: 'member' },
      ],
      likedByEmails: ['aarav.sharma@iitb.ac.in', 'diya.venkatesh@vit.ac.in'],
    },
    {
      authorEmail: 'diya.venkatesh@vit.ac.in',
      categorySlug: 'hardware-software',
      title: 'SparshBraille Refreshable 6-Dot Tactile Reader',
      shortDescription:
        'Low-cost electromechanical Braille cell array translating EPUB textbooks via Raspberry Pi Pico into tactile reading lines.',
      detailedDescription:
        'Commercial refreshable Braille displays cost over ₹1.5 lakh. SparshBraille uses miniature bistable micro-solenoids and shift registers driven by a Raspberry Pi Pico to render 8-cell Braille lines at under ₹12,000.',
      problemStatement:
        'Visually impaired college students lack affordable access to dynamic STEM textbooks and code editors in Braille.',
      proposedSolution:
        'Modular 8-cell 3D-printed cam-actuated Braille blocks paired with a Python EPUB/Markdown parser.',
      mainFeatures:
        'Modular 8-cell tactile rail; USB-C HID & EPUB parser; Adjustable reading pace buttons.',
      realWorldUseCases: 'Inclusive university libraries, STEM accessibility labs.',
      targetAudience: 'Visually impaired students and campus accessibility centers.',
      futureImprovements: 'Bluetooth Low Energy keyboard pairing for direct note taking.',
      howItWorks:
        'Python host script converts UTF-8 text to Grade-1 Braille bitmasks and streams frames over serial to the RP2040.',
      installationInstructions: '1. Assemble 3D-printed pin guides.\n2. Solder 74HC595 driver PCB.\n3. Upload MicroPython firmware.',
      setupRequirements: 'Raspberry Pi Pico, Python 3.10+.',
      usageSteps: '1. Load EPUB file on host.\n2. Press next-line thumb button.\n3. Read tactile dots.',
      programmingLanguages: 'Python, C',
      frameworks: 'Pico SDK',
      libraries: 'PySerial, EbookLib',
      tools: 'KiCad, OpenSCAD',
      hardwareComponents: 'Raspberry Pi Pico (RP2040), 74HC595 Shift Registers, 5V Micro-Solenoids, Resin Pin Caps',
      softwareRequirements: 'Python 3.10+',
      githubUrl: 'https://github.com/diyavenkatesh/sparsh-braille',
      deployedUrl: '',
      documentationUrl: 'https://github.com/diyavenkatesh/sparsh-braille/wiki',
      demoVideoUrl: '',
      projectType: 'team',
      teamMemberCount: 2,
      teamLeaderName: 'Diya Venkatesh',
      teamLeaderRollNumber: '22BCE0412',
      teamLeaderDepartment: 'Computer Science and Engineering',
      isFeatured: true,
      publishedAt: daysAgo(5),
      techTags: ['Python', 'C', 'RP2040', 'Embedded', 'OpenSCAD'],
      teamMembers: [
        { name: 'Diya Venkatesh', rollNumber: '22BCE0412', department: 'Computer Science and Engineering', email: 'diya.venkatesh@vit.ac.in', role: 'leader' },
        { name: 'Harish Kumar', rollNumber: '22BME0194', department: 'Mechanical Engineering', email: '', role: 'member' },
      ],
      likedByEmails: ['aarav.sharma@iitb.ac.in', 'meera.nair@nitt.edu', 'rohan.deshmukh@rvce.edu.in'],
    },
    {
      authorEmail: 'rohan.deshmukh@rvce.edu.in',
      categorySlug: 'hardware',
      title: 'SolarBench Off-Grid Campus Study Kiosk',
      shortDescription:
        'Weatherproof outdoor study bench integrating 150W bifacial solar canopy, USB-PD laptop charging, and warm task lighting.',
      detailedDescription:
        'Designed for open-air college courtyards, SolarBench houses a 48Ah LiFePO4 battery pack inside a tamper-proof powder-coated steel frame with four 65W USB-C Power Delivery ports and dusk-sensing LED strips.',
      problemStatement:
        'Students studying outdoors or during campus power outages often have nowhere to charge laptops.',
      proposedSolution:
        'Self-contained solar-powered courtyard bench with high-efficiency MPPT regulation and thermal cutoff protection.',
      mainFeatures:
        '4x 65W USB-C PD ports; Dusk-to-dawn warm LED canopy; Weatherproof IP65 enclosure.',
      realWorldUseCases: 'University quads, hostel lawns, bus shelters.',
      targetAudience: 'College campuses and public libraries.',
      futureImprovements: 'Integrated ambient air quality display.',
      howItWorks:
        'Bifacial 150W solar panel charges a 12.8V LiFePO4 bank through an MPPT controller feeding buck-boost USB-C PD modules.',
      installationInstructions: '1. Weld tubular steel base.\n2. Mount tempered glass solar canopy.\n3. Wire fuse block & PD boards.',
      setupRequirements: '24V/12V DC crimping tools, multimeter.',
      usageSteps: '1. Plug USB-C laptop cable into armrest port.\n2. Toggle study lamp switch after dusk.',
      programmingLanguages: '',
      frameworks: '',
      libraries: '',
      tools: 'SolidWorks, AutoCAD',
      hardwareComponents: '150W Bifacial Solar Panel, 12.8V 48Ah LiFePO4 Battery, Victron MPPT 75/15, IP65 USB-C PD Modules',
      softwareRequirements: '',
      githubUrl: 'https://github.com/rohan-avionics/solarbench-cad',
      deployedUrl: '',
      documentationUrl: '',
      demoVideoUrl: '',
      projectType: 'individual',
      teamMemberCount: 1,
      teamLeaderName: '',
      teamLeaderRollNumber: '',
      teamLeaderDepartment: '',
      isFeatured: false,
      publishedAt: daysAgo(12),
      techTags: ['Solar', 'Hardware', 'CAD', 'Power Electronics'],
      teamMembers: [],
      likedByEmails: ['aarav.sharma@iitb.ac.in'],
    },
  ];

  // Upsert tech helper
  const techIdMap = new Map<string, number>();
  async function getTechId(name: string): Promise<number> {
    const slug = slugify(name);
    if (techIdMap.has(slug)) return techIdMap.get(slug)!;
    const existing = await db
      .select()
      .from(technologies)
      .where(eq(technologies.slug, slug))
      .limit(1);
    if (existing.length) {
      techIdMap.set(slug, existing[0].id);
      return existing[0].id;
    }
    const [inserted] = await db
      .insert(technologies)
      .values({ name, slug })
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      techIdMap.set(slug, inserted.id);
      return inserted.id;
    }
    const refetch = await db.select().from(technologies).where(eq(technologies.slug, slug)).limit(1);
    techIdMap.set(slug, refetch[0].id);
    return refetch[0].id;
  }

  for (const p of seedProjects) {
    const authorId = createdUsers[p.authorEmail];
    const categoryId = catMap.get(p.categorySlug) || catMap.values().next().value!;
    const [insertedProj] = await db
      .insert(projects)
      .values({
        authorId,
        categoryId,
        title: p.title,
        shortDescription: p.shortDescription,
        detailedDescription: p.detailedDescription,
        problemStatement: p.problemStatement,
        proposedSolution: p.proposedSolution,
        mainFeatures: p.mainFeatures,
        realWorldUseCases: p.realWorldUseCases,
        targetAudience: p.targetAudience,
        futureImprovements: p.futureImprovements,
        howItWorks: p.howItWorks,
        installationInstructions: p.installationInstructions,
        setupRequirements: p.setupRequirements,
        usageSteps: p.usageSteps,
        programmingLanguages: p.programmingLanguages,
        frameworks: p.frameworks,
        libraries: p.libraries,
        tools: p.tools,
        hardwareComponents: p.hardwareComponents,
        softwareRequirements: p.softwareRequirements,
        githubUrl: p.githubUrl,
        deployedUrl: p.deployedUrl,
        documentationUrl: p.documentationUrl,
        demoVideoUrl: p.demoVideoUrl,
        screenshots: [],
        projectType: p.projectType,
        teamMemberCount: p.teamMemberCount,
        teamLeaderName: p.teamLeaderName,
        teamLeaderRollNumber: p.teamLeaderRollNumber,
        teamLeaderDepartment: p.teamLeaderDepartment,
        status: 'published',
        isFeatured: p.isFeatured,
        likesCount: p.likedByEmails.length,
        publishedAt: p.publishedAt,
      })
      .returning();

    for (const tag of p.techTags) {
      const tid = await getTechId(tag);
      await db
        .insert(projectTechnologies)
        .values({ projectId: insertedProj.id, technologyId: tid })
        .onConflictDoNothing();
    }

    for (const tm of p.teamMembers) {
      const memberUserId = tm.email && createdUsers[tm.email] ? createdUsers[tm.email] : null;
      await db.insert(projectTeamMembers).values({
        projectId: insertedProj.id,
        memberUserId,
        name: tm.name,
        rollNumber: tm.rollNumber,
        department: tm.department,
        email: tm.email,
        role: tm.role,
      });
    }

    for (const likerEmail of p.likedByEmails) {
      const likerId = createdUsers[likerEmail];
      if (likerId && likerId !== authorId) {
        await db
          .insert(projectLikes)
          .values({ projectId: insertedProj.id, userId: likerId })
          .onConflictDoNothing();
      }
    }
  }

  // Seed one private recommendation & notification so owner dashboard is rich on first login
  const aaravId = createdUsers['aarav.sharma@iitb.ac.in'];
  const meeraId = createdUsers['meera.nair@nitt.edu'];
  const allProjects = await db.select().from(projects);
  const krishi = allProjects.find((pr) => pr.title.includes('KrishiPulse'));
  if (krishi && aaravId && meeraId) {
    await db.insert(projectRecommendations).values({
      projectId: krishi.id,
      senderId: meeraId,
      remark: 'Impressive solar budget calculations on the STM32WL55 node. Consider adding an open CSV export endpoint for agricultural extension officers.',
      status: 'active',
    });
    await db.insert(notifications).values([
      {
        userId: aaravId,
        type: 'like',
        title: 'New appreciation on your innovation',
        message: 'Your project "KrishiPulse LoRaWAN Soil & Microclimate Mesh" received new likes.',
        relatedProjectId: krishi.id,
        isRead: false,
      },
      {
        userId: aaravId,
        type: 'recommendation',
        title: 'New private recommendation',
        message: 'You received a private remark on "KrishiPulse LoRaWAN Soil & Microclimate Mesh". Open your dashboard to read it.',
        relatedProjectId: krishi.id,
        isRead: false,
      },
    ]);
  }

  await db.insert(activityLogs).values({
    actorId: createdUsers['admin@simplycampus.edu'],
    action: 'platform_initialized',
    targetType: 'system',
    targetId: 'seed',
    metadata: { categories: 4, projects: seedProjects.length },
  });
}
