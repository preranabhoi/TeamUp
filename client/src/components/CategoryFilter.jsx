import { PROJECT_CATEGORIES } from "../services/projectService";

const CategoryFilter = ({ selectedCategory, onSelectCategory }) => {
  return (
    <div
      className="category-pills"
      role="group"
      aria-label="Filter projects by category"
    >
      <button
        type="button"
        className={`category-pill ${selectedCategory === "" ? "active" : ""}`}
        onClick={() => onSelectCategory("")}
      >
        All Categories
      </button>
      {PROJECT_CATEGORIES.map((category) => (
        <button
          key={category}
          type="button"
          className={`category-pill ${
            selectedCategory === category ? "active" : ""
          }`}
          onClick={() => onSelectCategory(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
};

export default CategoryFilter;
