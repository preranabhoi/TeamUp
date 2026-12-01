import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import JoinRequest from "../models/JoinRequest.js";
import GitHubInvitation from "../models/GitHubInvitation.js";

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log("Clearing existing data...");
    await Promise.all([
      GitHubInvitation.deleteMany({}),
      JoinRequest.deleteMany({}),
      Project.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log("Creating sample student users...");
    // Use User.create so the pre-save bcrypt hook hashes all passwords
    const users = await User.create([
      {
        name: "Aarav Sharma",
        email: "aarav@teamup.dev",
        password: "Password123!",
        skills: ["React", "Node.js", "MongoDB", "Express"],
        bio: "CS junior interested in building full-stack student developer tools.",
        githubUsername: "aarav-sharma",
      },
      {
        name: "Maya Patel",
        email: "maya@teamup.dev",
        password: "Password123!",
        skills: ["Figma", "UI/UX", "Tailwind CSS", "User Research"],
        bio: "Design student passionate about accessible web interfaces.",
        githubUsername: "maya-patel",
      },
      {
        name: "Rohan Verma",
        email: "rohan@teamup.dev",
        password: "Password123!",
        skills: ["Python", "Machine Learning", "Data Analysis", "FastAPI"],
        bio: "Data science undergrad exploring NLP and climate datasets.",
        githubUsername: "rohan-verma",
      },
      {
        name: "Priya Nair",
        email: "priya@teamup.dev",
        password: "Password123!",
        skills: ["Marketing", "Business Strategy", "Pitch Decks", "Finance"],
        bio: "BBA student looking to team up with engineers for startup competitions.",
        githubUsername: "priya-nair",
      },
    ]);

    const [aarav, maya, rohan, priya] = users;

    console.log("Creating sample projects across categories...");
    const projects = await Project.create([
      {
        title: "CampusRide - Student Carpooling Platform",
        description:
          "A web application that helps university students share daily commutes safely using verified campus emails and route matching.",
        category: "Technology",
        requiredSkills: ["React", "Node.js", "MongoDB", "Google Maps API"],
        creator: aarav._id,
        teamSize: 4,
        status: "Open",
        githubRepoUrl: "https://github.com/aarav-sharma/campus-ride",
        githubRepoOwner: "aarav-sharma",
        githubRepoName: "campus-ride",
      },
      {
        title: "EcoTrack - Hostel Energy & Waste Dashboard",
        description:
          "An initiative to track electricity and recycling metrics across college hostels and reward eco-friendly floors.",
        category: "Social Impact",
        requiredSkills: ["React", "Data Visualization", "Community Outreach"],
        creator: maya._id,
        teamSize: 3,
        status: "Open",
      },
      {
        title: "StudyBuddy UI Kit & Accessibility Audit",
        description:
          "Designing a cohesive, WCAG-compliant component library and mobile-first prototype for peer tutoring platforms.",
        category: "Design",
        requiredSkills: ["Figma", "Design Systems", "Prototyping", "CSS"],
        creator: maya._id,
        teamSize: 2,
        status: "Open",
        githubRepoUrl: "https://github.com/maya-patel/studybuddy-ui-kit",
        githubRepoOwner: "maya-patel",
        githubRepoName: "studybuddy-ui-kit",
      },
      {
        title: "CropGuard - Plant Disease Detection Study",
        description:
          "Researching lightweight computer vision models that can classify crop leaf diseases offline on low-end Android phones.",
        category: "Research",
        requiredSkills: ["Python", "PyTorch", "TensorFlow Lite", "Research Writing"],
        creator: rohan._id,
        teamSize: 3,
        status: "Open",
        githubRepoUrl: "https://github.com/rohan-verma/cropguard-ml",
        githubRepoOwner: "rohan-verma",
        githubRepoName: "cropguard-ml",
      },
      {
        title: "SkillSwap - Micro-Freelance Marketplace Plan",
        description:
          "Building the business model, pricing strategy, and MVP roadmap for a campus marketplace where students trade tutoring and design gigs.",
        category: "Business",
        requiredSkills: ["Market Research", "Financial Modeling", "React", "Node.js"],
        creator: priya._id,
        teamSize: 4,
        status: "Open",
      },
      {
        title: "OpenNotes - Collaborative Exam Prep Archive",
        description:
          "A community-curated repository of lecture summaries, past paper solutions, and study guides organized by department.",
        category: "Other",
        requiredSkills: ["Markdown", "Express", "Search Indexing", "UI Design"],
        creator: aarav._id,
        teamSize: 3,
        status: "Open",
      },
    ]);

    console.log("Creating sample join requests...");
    await JoinRequest.create([
      {
        project: projects[0]._id,
        applicant: maya._id,
        message: "I would love to design the CampusRide onboarding and map UI in Figma.",
        status: "Pending",
      },
      {
        project: projects[3]._id,
        applicant: aarav._id,
        message: "I can help build a clean web portal to upload test leaf images and view model predictions.",
        status: "Accepted",
      },
    ]);

    console.log("Seed completed successfully!");
    console.log("Sample login credentials (password for all: Password123!):");
    users.forEach((u) =>
      console.log(`  - ${u.name}: ${u.email} (GitHub: @${u.githubUsername})`)
    );
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
