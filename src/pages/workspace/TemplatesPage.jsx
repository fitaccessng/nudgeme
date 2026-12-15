import TemplateCard from "../../components/TemplateCard.jsx";
import { templates } from "../../data/templates.js";

export default function WorkspaceTemplatesPage({ onSelect }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="section-overline">A GOOD PLACE TO START</div>
          <h1>Popup templates</h1>
          <p>Distinctive starting points, ready to make your own.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map((template, index) => (
          <TemplateCard
            key={template.id}
            template={template}
            actionLabel="Customize this template"
            onAction={() => onSelect(template)}
            animationDelay={index * 70}
          />
        ))}
      </div>
    </>
  );
}
