
import { useState, useEffect, useMemo } from "react";
import "./SkillGapAnalysis.css";

function normalizeSkill(value) {
  const skill = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, "");

  const aliases = {
    reactjs: "react",
    nodejs: "node",
    js: "javascript",
    uiuxdesign: "uiux",
    uiux: "uiux"
  };

  return aliases[skill] || skill;
}

function SkillGapAnalysis({ currentUser }) {
  const userId = currentUser?.userId || "unknown";
  const storageKey = `unicareerSkills_${userId}`;

  const [mySkills, setMySkills] = useState([]);
  const [careers, setCareers] = useState([]);
  const [selectedCareerId, setSelectedCareerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const levelPercentage = {
    Beginner: 30,
    Intermediate: 65,
    Advanced: 90
  };

  useEffect(() => {
    function loadSkills() {
      try {
        const saved = localStorage.getItem(storageKey);
        const parsed = saved ? JSON.parse(saved) : [];
        setMySkills(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMySkills([]);
      }
    }

    loadSkills();

    window.addEventListener("unicareerSkillsUpdated", loadSkills);

    return () => {
      window.removeEventListener("unicareerSkillsUpdated", loadSkills);
    };
  }, [storageKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCareers() {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("unicareerToken");

        if (!token) {
          throw new Error("Please log in again to view careers.");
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

        const formattedCareers = careerList.map(career => ({
          ...career,
          skills: Array.isArray(career.requiredSkills)
            ? career.requiredSkills
            : []
        }));

        setCareers(formattedCareers);

        if (formattedCareers.length > 0) {
          setSelectedCareerId(
            String(formattedCareers[0]._id || formattedCareers[0].title)
          );
        }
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

  const career = useMemo(() => {
    return careers.find(
      item =>
        String(item._id || item.title) === selectedCareerId
    ) || null;
  }, [careers, selectedCareerId]);

  function findSkill(skillName) {
    return mySkills.find(skill => {
      const name = typeof skill === "string"
        ? skill
        : skill.skillName || skill.name;

      return normalizeSkill(name) === normalizeSkill(skillName);
    });
  }

  const requiredSkills = career?.skills || [];

  const matchedSkills = requiredSkills.filter(
    skill => findSkill(skill)
  );

  const missingSkills = requiredSkills.filter(
    skill => !findSkill(skill)
  );

  const progress = requiredSkills.length
    ? Math.round(
        (matchedSkills.length / requiredSkills.length) * 100
      )
    : 0;

  return (
    <div className="skill-page" id="skills">
      <div className="skill-header">
        <div>
          <p className="skill-subtitle">CAREER DEVELOPMENT</p>
          <h1>Skill Gap Analysis</h1>
          <p>
            Discover your missing skills and improve your career readiness.
          </p>
        </div>

        <div className="skill-icon">✦</div>
      </div>

      <div className="skill-career-select">
        <label htmlFor="career">Select Your Career</label>

        <select
          id="career"
          value={selectedCareerId}
          onChange={e => setSelectedCareerId(e.target.value)}
          disabled={loading || careers.length === 0}
        >
          {careers.map(item => (
            <option
              key={item._id || item.title}
              value={String(item._id || item.title)}
            >
              {item.title}
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="skill-stat-card">
          <h2>Loading Careers...</h2>
          <p>Fetching careers from the database.</p>
        </div>
      )}

      {error && (
        <div className="skill-stat-card">
          <h2>Unable to Load Careers</h2>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && careers.length === 0 && (
        <div className="skill-stat-card">
          <h2>No Careers Available</h2>
          <p>Careers added by the administrator will appear here.</p>
        </div>
      )}

      {!loading && !error && career && (
        <>
          <div className="skill-stats">
            <div className="skill-stat-card">
              <span>Required Skills</span>
              <h2>{requiredSkills.length}</h2>
              <p>Skills for this career</p>
            </div>

            <div className="skill-stat-card">
              <span>Skills You Have</span>
              <h2>{matchedSkills.length}</h2>
              <p>Skills already added</p>
            </div>

            <div className="skill-stat-card">
              <span>Missing Skills</span>
              <h2>{missingSkills.length}</h2>
              <p>Skills to learn</p>
            </div>
          </div>

          <div className="skill-content">
            <div className="skill-list">
              <h2>Your Skill Overview</h2>
              <p>Compare your skills with career requirements.</p>

              {requiredSkills.length > 0 ? (
                requiredSkills.map(skillName => {
                  const skill = findSkill(skillName);

                  const level = typeof skill === "object"
                    ? skill.level
                    : null;

                  const percentage = skill
                    ? levelPercentage[level] || 30
                    : 0;

                  return (
                    <div className="skill-item" key={skillName}>
                      <div className="skill-info">
                        <h3>{skillName}</h3>

                        <span>
                          {skill
                            ? `${level || "Added"} - ${percentage}%`
                            : "Not Added"}
                        </span>
                      </div>

                      <div className="skill-progress">
                        <div
                          className="skill-progress-fill"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>

                      <p className="skill-gap-text">
                        {skill
                          ? `You have this skill (${level || "Added"})`
                          : "Missing skill - You need to learn this"}
                      </p>
                    </div>
                  );
                })
              ) : (
                <p>No required skills added for this career yet.</p>
              )}
            </div>

            <div className="skill-tips">
              <div className="tips-icon">✦</div>

              <h2>Skill Gap Summary</h2>
              <p>Your current skill coverage for {career.title}.</p>

              <h3>{progress}% Skill Coverage</h3>

              <div className="skill-progress">
                <div
                  className="skill-progress-fill"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>

              <h3>Recommended Skills to Learn</h3>

              {missingSkills.length > 0 ? (
                <ul>
                  {missingSkills.map(skill => (
                    <li key={skill}>{skill}</li>
                  ))}
                </ul>
              ) : (
                <p>
                  You have all the required skills for this career!
                </p>
              )}
            </div>
          </div>

          {mySkills.length === 0 && (
            <p className="skill-gap-text">
              No skills found. Please add your skills in My Skills first.
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default SkillGapAnalysis;
