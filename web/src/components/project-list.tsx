import { projects } from '@/content/portfolio';

export function ProjectList() {
  return (
    <div className="project-list">
      {projects.map((project, index) => (
        <article key={project.name} className="project-row">
          <span className="eyebrow">0{index + 1}</span>
          <div><h3>{project.name}</h3><p>{project.description}</p><small>{project.stack}</small></div>
          <a href={project.repo}>Repository ↗</a>
        </article>
      ))}
    </div>
  );
}
