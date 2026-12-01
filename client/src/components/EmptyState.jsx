import { FolderSearch } from "lucide-react";

const EmptyState = ({
  icon: Icon = FolderSearch,
  title = "Nothing found",
  description = "Try adjusting your filters or creating a new item.",
  action,
}) => {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={24} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
};

export default EmptyState;
