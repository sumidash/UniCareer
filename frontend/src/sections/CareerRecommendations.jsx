
import { useEffect, useMemo, useState } from "react";
import "./CareerRecommendations.css";

function normalize(value) {
  return String(value || "").toLowerCase().trim();
}

function normalizeSkill(value) {
  const skill = normalize(value).replace(/[^a-z0-9]/g, "");

  const aliases = {
    reactjs: "react",
    nodejs: "node",
    js: "javascript",
    uiuxdesign: "uiux",
    uiux: "uiux",
    mongodb: "mongodb",
    mysql: "mysql"
  };

  return aliases[skill] || skill;
}

function createCareer(title) {
  return {
    title,
    category: "Career Exploration",
    description: `${title} is a professional career path where you can develop specialized knowledge, practical skills and industry experience.`,
    skills: [
      "Communication",
      "Problem Solving",
      "Technical Knowledge",
      "Critical Thinking",
      "Practical Experience"
    ],
    opportunities: [
      `${title} Specialist`,
      `${title} Professional`,
      `${title} Consultant`
    ],
    learning: [
      `Research about ${title}`,
      "Learn fundamental concepts",
      "Develop relevant professional skills",
      "Practice real-world projects",
      "Build a professional portfolio"
    ],
    isCustomCareer: true
  };
}

function calculateMatch(career, userSkillNames) {
  const skills = Array.isArray(career.skills) ? career.skills : [];

  const matchedSkills = skills.filter((requiredSkill) =>
    userSkillNames.includes(normalizeSkill(requiredSkill))
  );

  const missingSkills = skills.filter(
    (skill) => !matchedSkills.includes(skill)
  );

  const percentage = skills.length
    ? Math.round((matchedSkills.length / skills.length) * 100)
    : 0;

  return {
    ...career,
    matchedSkills,
    missingSkills,
    percentage
  };
}

function CareerRecommendations({ mySkills = [] }) {
  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCareer, setSelectedCareer] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCareers() {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("unicareerToken");

        if (!token) {
          throw new Error("Please log in again to view career recommendations.");
        }

        const response = await fetch(
          "http://localhost:5000/api/admin/student/careers",
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load careers.");
        }

        const careerList = Array.isArray(data.careers)
          ? data.careers
          : [];

        const formattedCareers = careerList.map((career) => {
          const requiredSkills = Array.isArray(career.requiredSkills)
            ? career.requiredSkills
            : [];

          return {
            ...career,
            skills: requiredSkills,
            opportunities: [
              `${career.title} Specialist`,
              `${career.title} Professional`,
              `${career.title} Consultant`
            ],
            learning: requiredSkills.length
              ? [
                  `Learn the fundamentals of ${career.title}`,
                  ...requiredSkills.map((skill) => `Learn ${skill}`),
                  "Practice with real-world projects",
                  "Build a professional portfolio"
                ]
              : [
                  "Research the career requirements",
                  "Learn the fundamental concepts",
                  "Practice with relevant projects"
                ]
          };
        });

        setCareers(formattedCareers);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to connect to the server.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchCareers();

    return () => controller.abort();
  }, []);

  const userSkillNames = useMemo(() => {
    return mySkills
      .map((skill) =>
        normalizeSkill(
          typeof skill === "string"
            ? skill
            : skill.skillName || skill.name
        )
      )
      .filter(Boolean);
  }, [mySkills]);

  const recommendations = useMemo(() => {
    return careers
      .map((career) => calculateMatch(career, userSkillNames))
      .sort((a, b) => b.percentage - a.percentage);
  }, [careers, userSkillNames]);

  const handleSearch = (e) => {
    e.preventDefault();

    const query = search.trim();

    if (!query) return;

    const foundCareer = recommendations.find(
      (career) => normalize(career.title) === normalize(query)
    );

    const career = foundCareer || calculateMatch(
      createCareer(query),
      userSkillNames
    );

    setSelectedCareer(career);
  };

  const selectCareer = (career) => {
    setSearch(career.title);
    setSelectedCareer(career);
  };

  return (
    <div className="recommendations-page">

      <div className="recommendations-header">
        <p className="recommendations-label">
          YOUR FUTURE STARTS HERE
        </p>

        <h1>Personalized Career Recommendations</h1>

        <p>
          Discover careers that match your skills, explore opportunities
          and identify the skills you need to develop.
        </p>
      </div>

      <div className="personalized-summary">
        <div>
          <span className="summary-number">
            {mySkills.length}
          </span>
          <p>Your Added Skills</p>
        </div>

        <div>
          <span className="summary-number">
            {careers.length}
          </span>
          <p>Career Paths</p>
        </div>

        <div>
          <span className="summary-number">
            {recommendations[0]?.percentage || 0}%
          </span>
          <p>Best Career Match</p>
        </div>
      </div>

      <form
        className="career-search-form"
        onSubmit={handleSearch}
      >
        <input
          type="text"
          placeholder="Search any career you are interested in..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedCareer(null);
          }}
        />

        <button type="submit">
          Search Career
        </button>
      </form>

      {mySkills.length === 0 && (
        <div className="career-info-card">
          <h3>Add Your Skills</h3>

          <p>
            You have not added any skills yet. Add your skills in
            My Skills to receive personalized career recommendations.
          </p>
        </div>
      )}

      {loading && (
        <div className="career-info-card">
          <h3>Loading Careers...</h3>
          <p>Fetching career information from the database.</p>
        </div>
      )}

      {!loading && error && (
        <div className="career-info-card">
          <h3>Unable to Load Careers</h3>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && careers.length === 0 && (
        <div className="career-info-card">
          <h3>No Careers Available</h3>
          <p>
            Careers added by the administrator will appear here.
          </p>
        </div>
      )}

      {!loading && !error && careers.length > 0 && (
        <section className="popular-careers">

          <div className="recommendation-section-heading">
            <h2>Recommended Careers For You</h2>

            <p>
              Ranked according to your current skills.
            </p>
          </div>

          <div className="career-recommendation-grid">

            {recommendations.map((career) => (
              <div
                className="recommendation-card"
                key={career._id || career.title}
              >
                <span className="career-match">
                  {career.percentage}% Match
                </span>

                <h3>{career.title}</h3>

                <p>{career.description}</p>

                <div className="match-progress">
                  <div
                    className="match-progress-fill"
                    style={{
                      width: `${career.percentage}%`
                    }}
                  />
                </div>

                <p>
                  {career.matchedSkills.length} of{" "}
                  {career.skills.length} skills matched
                </p>

                <button
                  type="button"
                  onClick={() => selectCareer(career)}
                >
                  Explore Career →
                </button>
              </div>
            ))}

          </div>
        </section>
      )}

      {selectedCareer && (
        <section className="career-details">

          <div className="career-details-header">
            <div>
              <p className="recommendations-label">
                CAREER DETAILS
              </p>

              <h2>{selectedCareer.title}</h2>
            </div>

            <button
              type="button"
              className="close-career"
              onClick={() => setSelectedCareer(null)}
            >
              Clear
            </button>
          </div>

          <div className="career-info-card">
            <h3>Career Overview</h3>
            <p>{selectedCareer.description}</p>

            {selectedCareer.category && (
              <p>Category: {selectedCareer.category}</p>
            )}

            {selectedCareer.averageSalary && (
              <p>Average Salary: {selectedCareer.averageSalary}</p>
            )}

            {selectedCareer.demand && (
              <p>Industry Demand: {selectedCareer.demand}</p>
            )}
          </div>

          <div className="career-info-card">
            <h3>Your Career Match</h3>

            <h2 className="match-percentage">
              {selectedCareer.percentage}%
            </h2>

            <p>
              {selectedCareer.matchedSkills.length} matching skills
              out of {selectedCareer.skills.length} required skills.
            </p>
          </div>

          <div className="career-info-card">
            <h3>Required Skills</h3>

            <div className="career-skills">
              {selectedCareer.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </div>

          <div className="career-info-card">
            <h3>Your Matching Skills</h3>

            {selectedCareer.matchedSkills.length > 0 ? (
              <div className="career-skills">
                {selectedCareer.matchedSkills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            ) : (
              <p>No matching skills found yet.</p>
            )}
          </div>

          <div className="career-info-card">
            <h3>Skills You Need to Develop</h3>

            {selectedCareer.missingSkills.length > 0 ? (
              <div className="career-skills missing-skills">
                {selectedCareer.missingSkills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            ) : (
              <p>
                You have all the listed required skills!
              </p>
            )}
          </div>

          <div className="career-info-card">
            <h3>Career Opportunities</h3>

            <ul>
              {selectedCareer.opportunities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="career-info-card">
            <h3>Recommended Learning Direction</h3>

            <ol>
              {selectedCareer.learning.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ol>
          </div>

        </section>
      )}

    </div>
  );
}

export default CareerRecommendations;
