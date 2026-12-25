import { ShieldCheck } from "lucide-react";
import type { Service } from "../../types";

type EducationPath = "all" | "degree" | "intermediate" | "school";

export function EducationExplorer({
  items,
  educationPath,
  educationCategory,
  educationBoard,
  educationClass,
  educationYear,
  educationRegulation,
  setEducationCategory,
  setEducationBoard,
  setEducationClass,
  setEducationYear,
  setEducationRegulation,
  onSelectPath,
}: {
  items: Service[];
  educationPath: EducationPath;
  educationCategory: string;
  educationBoard: string;
  educationClass: string;
  educationYear: string;
  educationRegulation: string;
  setEducationCategory: (value: string) => void;
  setEducationBoard: (value: string) => void;
  setEducationClass: (value: string) => void;
  setEducationYear: (value: string) => void;
  setEducationRegulation: (value: string) => void;
  onSelectPath: (path: EducationPath) => void;
}) {
  const educationBoards = [...new Set(items.map((item) => item.educationBoard).filter((v): v is string => Boolean(v)))].sort();
  const educationClasses = [...new Set(items.map((item) => item.educationClass).filter((v): v is string => Boolean(v)))].sort();
  const educationYears = [...new Set(items.map((item) => item.educationYear).filter((v): v is string => Boolean(v)))].sort((a, b) => Number(b) - Number(a));
  const educationRegulations = [...new Set(items.map((item) => item.educationRegulation).filter((v): v is string => Boolean(v)))].sort();
  const educationCategories = [...new Set(items.map((item) => item.category))].sort();

  const pathways = [
    { key: "degree" as const, title: "Degree students", description: "Internships, hackathons, certificates, scholarships and projects." },
    { key: "intermediate" as const, title: "Intermediate / PUC", description: "PYQ indexes, important questions and syllabus references." },
    { key: "school" as const, title: "School students", description: "Board-wise papers, revision guides and curriculum references." },
  ];

  return (
    <section className="education-explorer section-block">
      <div className="section-heading">
        <div>
          <div className="eyebrow">CHOOSE YOUR PATH</div>
          <h2>Find resources for your stage</h2>
        </div>
        <span className="sample-chip">Sample catalog</span>
      </div>
      <div className="education-path-grid">
        <button
          className={`education-path-card ${educationPath === "all" ? "education-path-active" : ""}`}
          onClick={() => onSelectPath("all")}
        >
          <strong>All learners</strong>
          <span>Browse every education resource.</span>
          <small>{items.length} sample listings</small>
        </button>
        {pathways.map((path) => (
          <button
            key={path.key}
            className={`education-path-card ${educationPath === path.key ? "education-path-active" : ""}`}
            onClick={() => onSelectPath(path.key)}
          >
            <strong>{path.title}</strong>
            <span>{path.description}</span>
            <small>{items.filter((item) => item.educationAudience === path.key).length} sample listings</small>
          </button>
        ))}
      </div>
      <div className="education-category-row" aria-label="Filter by resource type">
        <button
          className={educationCategory === "All resources" ? "education-category-active" : ""}
          onClick={() => setEducationCategory("All resources")}
        >
          All resources
        </button>
        {educationCategories.map((category) => (
          <button
            key={category}
            className={educationCategory === category ? "education-category-active" : ""}
            onClick={() => setEducationCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>
      <div className="education-filter-grid">
        <label>
          Board / curriculum
          <select value={educationBoard} onChange={(event) => setEducationBoard(event.target.value)}>
            <option>All curricula</option>
            {educationBoards.map((board) => <option key={board}>{board}</option>)}
          </select>
        </label>
        <label>
          Class / level
          <select value={educationClass} onChange={(event) => setEducationClass(event.target.value)}>
            <option>All levels</option>
            {educationClasses.map((level) => <option key={level}>{level}</option>)}
          </select>
        </label>
        <label>
          Exam year
          <select value={educationYear} onChange={(event) => setEducationYear(event.target.value)}>
            <option>All years</option>
            {educationYears.map((year) => <option key={year}>{year}</option>)}
          </select>
        </label>
        <label>
          Regulation / scheme
          <select value={educationRegulation} onChange={(event) => setEducationRegulation(event.target.value)}>
            <option>All regulations</option>
            {educationRegulations.map((regulation) => <option key={regulation}>{regulation}</option>)}
          </select>
        </label>
      </div>
      <div className="education-data-note">
        <ShieldCheck size={17} />
        <span>
          PYQ and syllabus entries are sample indexes only—official papers, verified links and current board regulations are not hosted yet. Confirm material with your school, board or university.
        </span>
      </div>
      <button className="education-clear-button" onClick={() => onSelectPath("all")}>
        Clear education filters
      </button>
    </section>
  );
}
