import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getRecruitmentStats } from '../api/recruitment';
import "../styles/account-detail.css";

const JobDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Extract the title from navigation state passed by JobsPage
  const jobTitle = location.state?.title || "Job Details";
  const jobMeta = location.state || {};
  const [applicationCount, setApplicationCount] = useState(jobMeta.applications || 0);

  useEffect(() => {
    let isMounted = true;

    const loadApplicationCount = async () => {
      try {
        const response = await getRecruitmentStats();
        const matchedJob = response.data.find((job) => job.id === jobMeta.jobId)
          || response.data.find((job) => job.title === jobTitle);

        if (isMounted && matchedJob) {
          setApplicationCount(matchedJob.applications ?? matchedJob.applied ?? 0);
        }
      } catch (error) {
        console.error('Failed to load application count:', error);
      }
    };

    loadApplicationCount();

    return () => {
      isMounted = false;
    };
  }, [jobMeta.jobId, jobTitle]);

  // Data mapping with 4 specific points per job
  const jobData = {
    "Software Developer": {
      responsibilities: ["Develop full-stack features.", "Maintain code quality.", "Optimize database performance.", "Collaborate with cross-functional teams."],
      requirements: ["3+ years experience.", "React/Node.js expertise.", "PostgreSQL management.", "Cloud (AWS/Azure)."],
      submission: ["Current Resume", "GitHub Profile Link", "Technical Portfolio", "Copy of relevant certifications"]
    },
    "Software Tester": {
      responsibilities: ["Execute manual/automated tests.", "Manage bug tracking.", "Participate in sprint planning.", "Document test results."],
      requirements: ["Selenium/Appium proficiency.", "Complex test plan creation.", "Jira experience.", "Agile/Scrum familiarity."],
      submission: ["Current Resume", "Sample Test Plan", "Automation Project Link", "Certifications (ISTQB preferred)"]
    },
    "Designer": {
      responsibilities: ["Create design systems.", "Work with engineering teams.", "Maintain accessibility standards.", "Create high-fidelity prototypes."],
      requirements: ["Expertise in Figma/Adobe Suite.", "User-centered design portfolio.", "Design system experience.", "WCAG accessibility knowledge."],
      submission: ["Current Resume", "Link to Dribbble/Behance Portfolio", "Case Study Presentation", "Design Tool Proficiency List"]
    },
    "UI/UX developer": {
      responsibilities: ["Conduct user research.", "Build responsive UI components.", "Optimize performance.", "Translate designs to pixel-perfect code."],
      requirements: ["Expertise in CSS frameworks (Tailwind/SASS).", "Deep understanding of responsive design.", "Experience with usability testing.", "Performance optimization techniques."],
      submission: ["Current Resume", "GitHub/CodePen Portfolio", "Link to a live deployed project", "UI/UX Case Study"]
    }
  };

  // Date mapping for the 4 specific jobs
  const dateMap = {
    "Software Developer": "29-06-2026",
    "Software Tester": "30-06-2026",
    "Designer": "01-07-2026",
    "UI/UX developer": "02-07-2026"
  };

  // Fallback for unexpected job titles
  const job = jobData[jobTitle] || { 
    responsibilities: [],
    requirements: ["Requirements not specified."], 
    submission: ["Current Resume"] 
  };

  return (
    <div className="crm-page" style={{ padding: '24px' }}>
      <button 
        className="ad-edit-btn" 
        onClick={() => navigate(-1)} 
        style={{ marginBottom: '20px' }}
      >
        ← Back
      </button>
      
      <div className="crm-card" style={{ padding: '30px', borderRadius: '12px', background: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        
        {/* Metadata Bar */}
        <div style={{ display: 'flex', gap: '30px', marginBottom: '20px', padding: '15px', background: '#f9fafb', borderRadius: '8px' }}>
            <div><strong>Date Posted:</strong> {dateMap[jobTitle] || '06-07-2026'}</div>
          <div><strong>Applications:</strong> {applicationCount}</div>
            <div><strong>Status:</strong> Viewing Applicants</div>
            <div><strong>Mode:</strong> {jobMeta.location || 'Remote'}</div>
        </div>

        <h2 style={{ fontSize: '24px', marginBottom: '20px', color: '#111827' }}>{jobTitle}</h2>
        
        {job.responsibilities.length > 0 && (
          <>
            <h3 style={{ fontSize: '18px', marginBottom: '10px', color: '#374151' }}>Responsibilities</h3>
            <ul style={{ marginBottom: '20px', paddingLeft: '20px', color: '#4b5563' }}>
              {job.responsibilities.map((r, i) => <li key={i} style={{ marginBottom: '8px' }}>{r}</li>)}
            </ul>
          </>
        )}
        
        <h3 style={{ fontSize: '18px', marginBottom: '10px', color: '#374151' }}>Requirements</h3>
        <ul style={{ marginBottom: '20px', paddingLeft: '20px', color: '#4b5563' }}>
          {job.requirements.map((req, i) => <li key={i} style={{ marginBottom: '8px' }}>{req}</li>)}
        </ul>

        {/* Merged Company Overview Section */}
        <h3 style={{ fontSize: '18px', marginBottom: '10px', color: '#374151' }}>Company Overview</h3>
        <p style={{ marginBottom: '20px', color: '#4b5563' }}>
            We are a Mumbai-based digital marketing agency specializing in social media marketing, search engine optimization, influencer marketing, and Google and Facebook ads. Our Digital Marketing services cover all important fields. With our experts, we build more than just business, we build trust with our customers.
            At DigitalDose, we provide experienced and result-driven digital marketing solutions to get your brand noticed and increase conversions. From social media marketing to web development and content creation, our professionals are qualified to make your business stand out online. 
            Our services also include neutral search marketing, affiliate marketing, e-commerce-A+ content cataloging, paid advertising, and content writing.
        </p>
        
        <h3 style={{ fontSize: '18px', marginBottom: '10px', color: '#374151' }}>Submission Required</h3>
        <ul style={{ marginBottom: '20px', paddingLeft: '20px', color: '#4b5563' }}>
          {job.submission.map((sub, i) => <li key={i} style={{ marginBottom: '8px' }}>{sub}</li>)}
        </ul>

        <div style={{ marginTop: '20px', padding: '15px', background: '#fef2f2', borderRadius: '8px' }}>
            <strong>Contact:</strong> +91 8104845843<br/>
            <strong>Website:</strong> <a href="http://www.digitaldose.in" target="_blank" rel="noopener noreferrer" style={{ color: '#ef4444' }}>www.digitaldose.in</a>
        </div>

        <button 
          className="ad-edit-btn" 
          style={{ 
            marginTop: '20px', 
            background: '#ef4444', 
            color: '#fff', 
            padding: '8px 24px', 
            width: 'auto',       
            display: 'block' 
          }}
          onClick={() => navigate(`/apply/${id}`, { state: { title: jobTitle } })}
        >
          Apply Now
        </button>
      </div>
    </div>
  );
};

export default JobDetail;